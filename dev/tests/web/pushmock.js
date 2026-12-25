// Mitteilungen im Browser: Erlaubnis, Abo des Geräts und der Dienst (server/mitteilungen.js) nachgebaut. Der echte Dienst läuft in dev/tests/server/ganz.mjs.
(function(){const P=window.__push={per:'default',antwort:'granted',sub:null,nr:0,ruf:[],plan:null,tot:[],aus:0,jetzt:201,key:null,weg:false,gezeigt:[],puffer:{}};
  window.PUSH_URL='https://dienst.test';const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const N=function(){};Object.defineProperty(N,'permission',{get:()=>P.per});N.requestPermission=async()=>{P.gefragt=(P.gefragt||0)+1;return P.per=P.antwort};Object.defineProperty(window,'Notification',{value:N,configurable:true,writable:true});
  const neu=async key=>{const kp=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),p=b64(await crypto.subtle.exportKey('raw',kp.publicKey)),a=b64(crypto.getRandomValues(new Uint8Array(16))),e='https://web.push.apple.com/abo'+(++P.nr);
    return {endpoint:e,options:{applicationServerKey:key},kp,toJSON:()=>({endpoint:e,keys:{p256dh:p,auth:a}}),async unsubscribe(){P.sub=null;return true}}};
  P.reg={active:{},pushManager:{getSubscription:async()=>P.sub,subscribe:async o=>{if(P.per!=='granted')throw new Error('NotAllowed');if(!o.userVisibleOnly)throw new Error('userVisibleOnly');return P.sub=await neu(o.applicationServerKey)}},getNotifications:async()=>P.gezeigt};
  Object.defineProperty(navigator,'serviceWorker',{value:{getRegistration:async()=>P.reg,ready:Promise.resolve(P.reg),register:async()=>P.reg,addEventListener(){}},configurable:true});if(!('PushManager' in window))window.PushManager=function(){};
  // Der Dienst: merkt sich Texte nach Prüfwert, fragt Fehlendes nach
  const echt=window.fetch;window.fetch=async(u,o)=>{u=String(u);if(!u.startsWith('https://dienst.test'))return echt(u,o);if(P.weg)throw new TypeError('Failed to fetch');const pf=u.slice(19)||'/',b=o&&o.body?JSON.parse(o.body):null,J=(j,st=200)=>new Response(JSON.stringify(j),{status:st});P.ruf.push({pf,b,auth:o&&o.headers&&o.headers.Authorization,ka:!!(o&&o.keepalive),n:o&&o.body?o.body.length:0});
    if(pf==='/'){if(!P.key){const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign']);P.key=b64(await crypto.subtle.exportKey('raw',kp.publicKey))}return J({k:P.key})}
    if(pf==='/still'){P.stumm=[...(P.stumm||[]),...b.i];return J({ok:1})}
    if(!/^Bearer tok-/.test(o.headers.Authorization||''))return J({err:'anmeldung'},401);if(P.st)return J({},P.st);
    if(pf==='/plan'){const alt=P.plan?P.plan.c:{},c={},fehlt=[];for(const x of b.p){c[x.h]={...alt[x.h],...x.c};if(Object.keys(b.g).some(k=>!c[x.h][k]))fehlt.push(x.h)}if(fehlt.length)return J({fehlt},409);P.plan={g:b.g,s:b.s,p:b.p,c};return J({n:b.p.length,tot:P.tot.splice(0),k:'f'.repeat(64)+'.'+b.s})}
    if(pf==='/pause'){if(P.altDienst)return J({err:'gibt es nicht'},404);P.pause=b.p[0]||null;return J({n:b.p.length})}if(pf==='/jetzt'){P.probe=b;return J({r:Object.fromEntries(Object.keys(b.g).map(k=>[k,P.jetzt]))})}if(pf==='/aus'){P.aus++;P.plan=null;return J({ok:1})}return J({},404)};
  // Entschlüsseln wie das Gerät (RFC 8291), unabhängig vom Code der App geschrieben
  const aus=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),C=crypto.subtle,T=new TextEncoder();
  P.lies=async(s,sub=P.sub)=>{const B=aus(s),salt=B.slice(0,16),n=B[20],as=B.slice(21,21+n),ct=B.slice(21+n),j=sub.toJSON().keys,mac=async(k,...d)=>new Uint8Array(await C.sign('HMAC',await C.importKey('raw',k,{name:'HMAC',hash:'SHA-256'},false,['sign']),new Uint8Array(d.flatMap(x=>[...x]))));
    const sh=new Uint8Array(await C.deriveBits({name:'ECDH',public:await C.importKey('raw',as,{name:'ECDH',namedCurve:'P-256'},false,[])},sub.kp.privateKey,256));
    const prk=await mac(aus(j.auth),sh),ikm=await mac(prk,T.encode('WebPush: info\0'),aus(j.p256dh),as,[1]),p2=await mac(salt,ikm),cek=(await mac(p2,T.encode('Content-Encoding: aes128gcm\0'),[1])).slice(0,16),iv=(await mac(p2,T.encode('Content-Encoding: nonce\0'),[1])).slice(0,12);
    let t=new Uint8Array(await C.decrypt({name:'AES-GCM',iv},await C.importKey('raw',cek,'AES-GCM',false,['decrypt']),ct)),e=t.length;while(e&&!t[e-1])e--;if(t[e-1]!==2)throw new Error('Trennzeichen');return new TextDecoder().decode(t.slice(0,e-1))};
})();
