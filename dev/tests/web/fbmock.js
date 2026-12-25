(function(){
  const store=new Map();window.__store=store;window.__writes=[];window.__errors=[];
  window.__deepFreeze=o=>o;
  window.addEventListener('error',e=>__errors.push('onerror: '+e.message));
  const ce=console.error;console.error=(...a)=>{__errors.push('console.error: '+a.map(x=>x&&x.stack||String(x)).join(' '));ce(...a)};
  // Mit localStorage „fb-fest“ übersteht der Nachbau einen Neustart der Seite, wie das echte Firebase: Server, Zwischenspeicher (cache), Warteschlange (queue) und Anmeldung.
  // __verloren = der nächste Schreibvorgang kommt an, aber die Antwort nicht, danach ist kein Netz.
  // __netz(false) = kein Netz: Schreiben wartet in der Schlange, Transaktionen scheitern, Zuhören liefert nur den Zwischenspeicher. __lat = Wartezeit bis zur Antwort in ms.
  const FEST=!!localStorage.getItem('fb-fest'),lies=(k,v)=>{try{return JSON.parse(localStorage.getItem('fb-'+k))??v}catch(e){return v}},merk=(k,v)=>localStorage.setItem('fb-'+k,JSON.stringify(v));
  let netz=!FEST||lies('netz',true);window.__lat=FEST?lies('lat',0):0;
  const queue=FEST?lies('queue',[]):[],cache=new Map(FEST?lies('cache',[]):[]);if(FEST)for(const[k,v]of lies('server',[]))store.set(k,v);
  const fest=()=>{if(FEST){merk('server',[...store]);merk('cache',[...cache]);merk('queue',queue.map(({p,d,m,x})=>({p,d,m,x})))}};
  if(FEST)Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>netz});
  const listeners=[],pend=new Map(),warte=ms=>new Promise(r=>setTimeout(r,ms));
  const cp=o=>JSON.parse(JSON.stringify(o));
  const mix=(a,b)=>{const o={...a};for(const k of Object.keys(b)){const v=b[k];o[k]=v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length&&a&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])?mix(a[k],v):v}return o}; // wie {merge:true}: {} ersetzt das ganze Feld
  const wende=(M,q)=>{if(q.x)M.delete(q.p);else M.set(q.p,q.m&&M.has(q.p)?mix(M.get(q.p),cp(q.d)):cp(q.d))};
  // wie Firestore: keine Arrays direkt in Arrays, kein undefined
  const bad=(v,inArr,pth)=>{if(v===undefined)return pth+' undefined';if(Array.isArray(v)){if(inArr)return pth+' nested array';for(let i=0;i<v.length;i++){const r=bad(v[i],true,pth+'['+i+']');if(r)return r}return ''}
    if(v&&typeof v==='object'){for(const k of Object.keys(v)){const r=bad(v[k],false,pth+'.'+k);if(r)return r}}return ''};
  const pruef=(data,path)=>{const why=bad(data,false,path);if(why){__errors.push('firestore invalid: '+why);throw{code:'invalid-argument'}}};
  // Was das Handy sieht: mit Netz der Server, ohne Netz der Zwischenspeicher, dazu das eigene, das noch wartet
  const sicht=()=>{if(!FEST)return store;const M=new Map(cache);for(const q of queue)wende(M,q);return M};
  const wartet=p=>pend.has(p)||queue.some(q=>q.p===p);
  function snap(l,meta){const docs=[],neu=new Map(),alt=l.war||new Map(),M=sicht();for(const[p,d]of M){if(!p.startsWith(l.col+'/'))continue;const rest=p.slice(l.col.length+1);if(rest.includes('/'))continue;const j=JSON.stringify(d),w=wartet(p);
      docs.push({id:rest,exists:true,metadata:{fromCache:!!meta.fromCache,hasPendingWrites:w},data:()=>JSON.parse(j)});neu.set(rest,[j,w])}
    const ch=[];for(const d of docs){const a=alt.get(d.id),n=neu.get(d.id);if(!a)ch.push({type:'added',doc:d});else if(a[0]!==n[0]||a[1]!==n[1])ch.push({type:'modified',doc:d,nur:a[0]===n[0]})}
    for(const[id,a]of alt)if(!neu.has(id))ch.push({type:'removed',doc:{id,exists:false,metadata:{fromCache:!!meta.fromCache,hasPendingWrites:false},data:()=>JSON.parse(a[0])}});
    l.war=neu;return{docs,size:docs.length,empty:!docs.length,metadata:meta,docChanges:o=>ch.filter(c=>(o&&o.includeMetadataChanges)||!c.nur)}}
  function emit(meta={fromCache:false,hasPendingWrites:false}){for(const l of listeners.slice())if(l.next)l.next(snap(l,meta))}
  window.__emit=emit;
  const melde=()=>{if(FEST&&netz){cache.clear();for(const[k,v]of store)cache.set(k,cp(v))}fest();emit({fromCache:FEST&&!netz,hasPendingWrites:queue.length>0||pend.size>0})};window.__melde=melde;
  const nein=()=>window.__denyWrites===true?'permission-denied':window.__denyWrites; // so lehnt der Server ab, überall gleich
  async function leeren(){while(netz&&queue.length){await warte(25+window.__lat);if(!netz||!queue.length)break;const q=queue.shift();if(window.__denyWrites){fest();q.nein&&q.nein({code:nein()});continue}__writes.push(q.p);wende(store,q);fest();q.ja&&q.ja();if(!queue.length)setTimeout(melde,15)}}
  window.__netz=an=>{if(an===undefined)return netz;netz=an;merk('netz',an);window.dispatchEvent(new Event(an?'online':'offline'));if(an){leeren();setTimeout(()=>{if(netz)melde()},60+window.__lat)}else setTimeout(melde,20)};
  if(FEST&&netz&&queue.length)setTimeout(leeren,40); // was beim Schließen noch wartete
  function colRef(path){return{doc(id){return docRef(path+'/'+id)},onSnapshot(opts,next,err){if(typeof opts==='function'){err=next;next=opts}const l={col:path,next,err};listeners.push(l);
    setTimeout(()=>{if(listeners.includes(l)&&(!FEST||cache.size||!netz))next(snap(l,{fromCache:true,hasPendingWrites:queue.length>0}))},5);
    setTimeout(()=>{if(listeners.includes(l)&&netz&&!window.__denyListen){if(FEST){cache.clear();for(const[k,v]of store)cache.set(k,cp(v));fest()}next(snap(l,{fromCache:false,hasPendingWrites:queue.length>0}))}},60+window.__lat);
    return()=>{const i=listeners.indexOf(l);if(i>=0)listeners.splice(i,1)}}}}
  const reihe=(p,d,m,x)=>new Promise((ja,nein)=>{queue.push({p,d,m,x,ja,nein});fest();emit({fromCache:!netz,hasPendingWrites:true});if(queue.length===1)leeren()});
  const plus=p=>pend.set(p,(pend.get(p)||0)+1),minus=p=>{const n=pend.get(p)-1;if(n)pend.set(p,n);else pend.delete(p)};
  function docRef(path){return{path,async delete(){if(window.__denyWrites)throw{code:nein()};if(FEST)return reihe(path,null,false,true);__writes.push(path);store.delete(path);emit({fromCache:false,hasPendingWrites:true});await warte(25);emit({fromCache:false,hasPendingWrites:false})},
    collection(sub){return colRef(path+'/'+sub)},async get(){await warte(10);if(window.__denyReads||!netz)throw{code:'unavailable'};const d=store.get(path);return{exists:!!d,data:()=>d&&cp(d)}},async set(data,opts){
    if(window.__denyWrites&&!FEST)throw{code:nein()};if(window.__denyEinmal&&path.endsWith('/'+window.__denyEinmal)){window.__denyEinmal='';throw{code:'resource-exhausted'}}pruef(data,path);const m=!!(opts&&opts.merge);if(FEST)return reihe(path,cp(data),m);
    __writes.push(path);plus(path);wende(store,{p:path,d:data,m});emit({fromCache:false,hasPendingWrites:true});
    await warte(25);setTimeout(()=>{minus(path);emit({fromCache:false,hasPendingWrites:pend.size>0})},15)}}}
  // Transaktion: liest immer den Server, schreibt nur, wenn sich dort inzwischen nichts geändert hat, sonst noch einmal; geht am Zwischenspeicher vorbei
  async function runTransaction(fn){for(let n=0;n<5;n++){const las=new Map(),will=[];await warte(10+window.__lat);if(!netz)throw{code:'unavailable'};
      const r=await fn({async get(ref){if(window.__denyReads)throw{code:'permission-denied'};const d=store.get(ref.path);las.set(ref.path,JSON.stringify(d));return{exists:!!d,data:()=>d&&cp(d)}},set(ref,d,o){pruef(d,ref.path);will.push({p:ref.path,d:cp(d),m:!!(o&&o.merge)})}});
      if(window.__zwischen){const f=window.__zwischen;window.__zwischen=null;f()}await warte(15+window.__lat);if(!netz)throw{code:'unavailable'};if(window.__denyWrites)throw{code:nein()};
      if([...las].some(([p,j])=>JSON.stringify(store.get(p))!==j))continue;for(const q of will){__writes.push(q.p);wende(store,q)}fest();if(will.length&&window.__verloren){window.__verloren=false;window.__netz(false);throw{code:'unavailable'}}if(will.length)setTimeout(melde,15);return r}
    throw{code:'aborted'}}
  const FS={enablePersistence:async()=>{},collection:p=>colRef(p),runTransaction};
  const users={'z@x.de':{uid:'u1',pw:'geheim1'}};let cur=FEST?lies('ich',window.__AUTH_START||null):window.__AUTH_START||null;const cbs=[];
  const pub=()=>cur?{uid:cur.uid,email:cur.email}:null;
  const fire=()=>{if(FEST)merk('ich',cur);cbs.forEach(cb=>cb(pub()))};if(FEST)Object.assign(users,lies('users',{}));
  const w=ms=>new Promise(r=>setTimeout(r,ms));
  const AUTH={get currentUser(){return cur?{uid:cur.uid,email:cur.email,getIdToken:async neu=>window.__token?window.__token(cur.uid,!!neu):'tok-'+cur.uid}:null},onAuthStateChanged(cb){cbs.push(cb);setTimeout(()=>cb(pub()),20);return()=>{}},
    async signInWithEmailAndPassword(e,p){await w(20);const u=users[e];if(!u||u.pw!==p)throw{code:'auth/invalid-credential'};cur={uid:u.uid,email:e};setTimeout(fire,5)},
    async createUserWithEmailAndPassword(e,p){await w(20);if(users[e])throw{code:'auth/email-already-in-use'};if(p.length<6)throw{code:'auth/weak-password'};users[e]={uid:'u'+(Object.keys(users).length+1),pw:p};if(FEST)merk('users',users);cur={uid:users[e].uid,email:e};setTimeout(fire,5)},
    async sendPasswordResetEmail(e){await w(10);window.__reset=e},
    async signOut(){cur=null;setTimeout(fire,5)}};
  window.__abbruch=e=>{for(const l of listeners.splice(0))l.err&&l.err(e)}; // der Server beendet das Zuhören
  window.__fbDa=()=>{window.firebase={initializeApp(){return{}},auth(){return AUTH},firestore(){return FS}}};if(!localStorage.getItem('fb-weg'))__fbDa(); // „fb-weg“ = die Firebase-Skripte ließen sich nicht laden
  window.FIREBASE_CONFIG={projectId:'test',apiKey:'k'};
  const t=new Date(),iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const td=iso(t),y=new Date(t);y.setDate(y.getDate()-1);const yd=iso(y);
  if(FEST&&store.size)return;
  store.set('users/u1/data/state',{v:2,habits:[
    {id:'h-beten',name:'Beten',emoji:'🤲',freq:'daily',target:5,labels:['Fajr','Dhuhr','Asr','Maghrib','Isha'],created:'2026-10-01',archived:false},
    {id:'h-lesen',name:'1 Seite lesen',emoji:'📚',freq:'daily',target:1,labels:[],created:'2026-10-01',archived:false}],
    todos:[{id:'t-old',title:'Alte Aufgabe',prio:'n',due:null,done:false}],plan:{text:'',days:{}},settings:{dayStart:4}});
  store.set('users/u1/data/m-'+td.slice(0,7),{days:{[td]:{mood:3,h:{'h-beten':[0]}},[yd]:{task:{text:'Gestern-Aufgabe',done:true},okay:'War okay'}}});
  if(yd.slice(0,7)!==td.slice(0,7))store.set('users/u1/data/m-'+yd.slice(0,7),{days:{[yd]:{task:{text:'Gestern-Aufgabe',done:true},okay:'War okay'}}});fest();
})();
