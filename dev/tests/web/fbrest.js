/* Nachbau der Firebase-REST-Schnittstelle (Anmeldung und Firestore) für die Claude-Widgets: eigene Konten, jedes sieht nur seine Daten (wie firestore.rules).
   Datei läuft im Browser (web_wid_tests.js) und in Node (dev/tests/claude-widget/). */
(function(G){
  const U={},D=new Map(),tok={};let n=0,clock=1;G.__rest={U,D,log:[],aus:false,vorCommit:null};
  const J=(s,b)=>({ok:s<300,status:s,json:async()=>JSON.parse(JSON.stringify(b)),text:async()=>JSON.stringify(b),headers:{get:()=>null}}),err=(s,m,st)=>J(s,{error:{code:s,message:m,status:st||'INVALID_ARGUMENT'}});
  const login=u=>{const id='id'+(++n),ref='ref-'+u.uid+'-'+u.v;tok[id]=u.uid;return {localId:u.uid,email:u.e,idToken:id,refreshToken:ref,expiresIn:'3600'}};
  const byId=uid=>Object.values(U).find(u=>u.uid===uid);
  G.__restFetch=async function(url,o={}){url=String(url);const R=G.__rest;await new Promise(r=>setTimeout(r,2));if(R.aus)throw new TypeError('Load failed');R.log.push(url.replace(/\?.*/,'').split('/').pop());
    const b=/x-www-form/.test((o.headers||{})['Content-Type']||'')?Object.fromEntries(new URLSearchParams(o.body)):JSON.parse(o.body||'{}');
    if((o.method||'GET')!=='POST')return err(405,'nur POST');
    const a=/accounts:(\w+)/.exec(url);if(a){const w=a[1];
      if(w==='signUp'){if(!b.email)return err(400,'ADMIN_ONLY_OPERATION');if(U[b.email])return err(400,'EMAIL_EXISTS');if((b.password||'').length<6)return err(400,'WEAK_PASSWORD');const u=U[b.email]={uid:'r'+(++n),e:b.email,p:b.password,v:1};return J(200,login(u))}
      if(w==='signInWithPassword'){const u=U[b.email];return u&&u.p===b.password?J(200,login(u)):err(400,'INVALID_LOGIN_CREDENTIALS')}
      const u=byId(tok[b.idToken]);if(!u)return err(400,'USER_NOT_FOUND');if(w==='lookup')return J(200,{users:[{localId:u.uid}]});if(w==='delete'){delete U[u.e];return J(200,{})}return err(400,'?')}
    if(/securetoken/.test(url)){const m=/^ref-(\w+)-(\d+)$/.exec(b.refresh_token||''),u=m&&byId(m[1]);if(!u)return err(400,m?'USER_NOT_FOUND':'INVALID_REFRESH_TOKEN');const l=login(u);return J(200,{id_token:l.idToken,refresh_token:l.refreshToken,expires_in:'3600',user_id:u.uid})}
    const uid=tok[/Bearer (.+)/.exec((o.headers||{}).Authorization||'')?.[1]],darf=p=>uid&&p.includes('/documents/users/'+uid+'/')&&byId(uid);
    if(/:batchGet$/.test(url)){if(!b.documents.every(darf))return err(403,'Missing or insufficient permissions.','PERMISSION_DENIED');return J(200,b.documents.map(p=>D.has(p)?{found:{name:p,fields:D.get(p).f,updateTime:D.get(p).t}}:{missing:p}))}
    if(/:commit$/.test(url)){if(!b.writes.every(w=>darf(w.delete||w.update.name)))return err(403,'Missing or insufficient permissions.','PERMISSION_DENIED');if(R.vorCommit){const f=R.vorCommit;R.vorCommit=null;f()}
      for(const w of b.writes){const p=w.delete||w.update.name,c=w.currentDocument;if(c&&c.updateTime&&(D.get(p)||{}).t!==c.updateTime)return err(400,'the stored version does not match','FAILED_PRECONDITION')}
      const seg=s=>{const L=[];for(const m of s.matchAll(/`((?:\\.|[^`\\])+)`|([A-Za-z_]\w*)/g))L.push(m[1]!=null?m[1].replace(/\\(.)/g,'$1'):m[2]);return L};
      for(const w of b.writes){if(w.delete){D.delete(w.delete);continue}const p=w.update.name,neu=JSON.parse(JSON.stringify(w.update.fields||{}));if(!w.updateMask){D.set(p,{f:neu,t:'T'+(++clock)});continue}
        const f=JSON.parse(JSON.stringify((D.get(p)||{f:{}}).f));for(const path of w.updateMask.fieldPaths){const s=seg(path);if(!s.length||s.map(x=>/^[A-Za-z_]\w*$/.test(x)?x:'`'+x+'`').join('.')!==path.replace(/`([A-Za-z_]\w*)`/g,'$1'))return err(400,'Invalid field path '+path);
          let von=neu,zu=f;for(let i=0;i<s.length-1;i++){von=von&&von[s[i]]&&von[s[i]].mapValue&&von[s[i]].mapValue.fields;if(!zu[s[i]]||!zu[s[i]].mapValue)zu[s[i]]={mapValue:{fields:{}}};if(!zu[s[i]].mapValue.fields)zu[s[i]].mapValue.fields={};zu=zu[s[i]].mapValue.fields}
          const k=s[s.length-1];if(von&&von[k]!==undefined)zu[k]=von[k];else delete zu[k]}D.set(p,{f,t:'T'+(++clock)})}
      return J(200,{commitTime:'T'+clock})}
    return err(404,'unbekannt '+url)};
  if(typeof window!=='undefined'){const echt=window.fetch.bind(window);window.fetch=(u,o)=>/identitytoolkit|securetoken|firestore\.googleapis/.test(String(u))?__restFetch(u,o):echt(u,o)}
})(typeof window!=='undefined'?window:globalThis);
