/* ---------- Profilbild: Foto wählen, rund zuschneiden, klein speichern ----------
   PIC (in store.js) ist ein fertiges JPEG als data:-Adresse, 320×320, etwa 15–30 KB. Es liegt in einem eigenen Dokument
   (Firestore `pic`, lokal `…:pic`), damit nicht bei jedem Haken das Bild mitgeschrieben wird. */
const FPX=320;
const initial=()=>{const n=S.settings.userName;return n?esc(Array.from(n)[0].toUpperCase()):''};
const cam='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.5h3l1.6-2.6h6.8L17 8.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.4" r="3.3"/></svg>';
let fotoIn=null;
function fotoPick(){sheet('');if(!fotoIn){fotoIn=document.createElement('input');fotoIn.type='file';fotoIn.accept='image/*';fotoIn.hidden=true;fotoIn.id='foto-in';document.body.append(fotoIn);
    fotoIn.addEventListener('change',()=>{const f=fotoIn.files&&fotoIn.files[0];fotoIn.value='';if(f)fotoLoad(f)})}
  fotoIn.click()}
function fotoLoad(file){const url=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{if(!im.naturalWidth){im.onerror();return}go({t:'foto',url,im,z:1,x:0,y:0})};
  im.onerror=()=>{URL.revokeObjectURL(url);toast('Dieses Bild lässt sich nicht öffnen. Nimm ein anderes Foto.')};im.src=url}
// Lage: z = Zoom (1 = füllt den Kreis gerade aus), x/y = Verschiebung der Bildmitte in Anteilen des Rahmens
function fotoClamp(f){const m=Math.min(f.im.naturalWidth,f.im.naturalHeight),a=f.im.naturalWidth/m,b=f.im.naturalHeight/m;f.z=Math.max(1,Math.min(5,f.z));
  const X=(a*f.z-1)/2,Y=(b*f.z-1)/2;f.x=Math.max(-X,Math.min(X,f.x));f.y=Math.max(-Y,Math.min(Y,f.y));return [a*f.z,b*f.z]}
function fotoPlace(){const f=UI.page,el=$('#foto-img');if(!f||f.t!=='foto'||!el)return;const [w,h]=fotoClamp(f);
  el.style.width=w*100+'%';el.style.height=h*100+'%';el.style.left=(50+f.x*100-w*50)+'%';el.style.top=(50+f.y*100-h*50)+'%';const r=$('#foto-z');if(r&&document.activeElement!==r)r.value=f.z}
function pFoto(){const f=UI.page;setTimeout(fotoPlace,0);
  return `<div class="ptopbar"><button type="button" class="txtbtn sec2" data-a="back">Abbrechen</button><h2>Ausschnitt</h2><button type="button" class="r txtbtn pri" data-a="fotosave">Sichern</button></div>
  <div class="fstage" id="foto-st"><img id="foto-img" src="${f.url}" alt="" draggable="false"></div>
  <input type="range" class="frange" id="foto-z" min="1" max="5" step="0.01" value="${f.z}" aria-label="Vergrößern">
  <span class="hint" style="text-align:center">Ziehen zum Verschieben, mit zwei Fingern vergrößern.</span>`}
const fotoP=new Map();let fotoD=0;
document.addEventListener('pointerdown',e=>{if(!e.target.closest||!e.target.closest('#foto-st'))return;e.preventDefault();fotoP.set(e.pointerId,[e.clientX,e.clientY]);fotoD=0;try{e.target.setPointerCapture(e.pointerId)}catch(err){}});
document.addEventListener('pointermove',e=>{const f=UI.page,p=fotoP.get(e.pointerId);if(!p||!f||f.t!=='foto')return;const s=$('#foto-st').getBoundingClientRect(),n=fotoP.size;
  f.x+=(e.clientX-p[0])/s.width/n;f.y+=(e.clientY-p[1])/s.width/n;fotoP.set(e.pointerId,[e.clientX,e.clientY]);
  if(n===2){const [a,b]=[...fotoP.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(fotoD){const z=Math.max(1,Math.min(5,f.z*d/fotoD)),k=z/f.z,cx=((a[0]+b[0])/2-s.left)/s.width-.5,cy=((a[1]+b[1])/2-s.top)/s.width-.5;f.x=cx+(f.x-cx)*k;f.y=cy+(f.y-cy)*k;f.z=z} // um die Finger herum
    fotoD=d}
  fotoPlace()});
['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,e=>{fotoP.delete(e.pointerId);fotoD=0}));
document.addEventListener('input',e=>{const f=UI.page;if(e.target.id!=='foto-z'||!f||f.t!=='foto')return;const z=+e.target.value,k=z/f.z;f.x*=k;f.y*=k;f.z=z;fotoPlace()});
function fotoCut(f){const [w,h]=fotoClamp(f),c=document.createElement('canvas'),x=c.getContext('2d');c.width=c.height=FPX;x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,FPX,FPX);
  x.drawImage(f.im,(.5+f.x-w/2)*FPX,(.5+f.y-h/2)*FPX,w*FPX,h*FPX);let u='';for(const q of [.86,.72,.55]){u=c.toDataURL('image/jpeg',q);if(u.length<60000)break}return u}
Object.assign(PAGES,{foto:pFoto});
Object.assign(ACT,{
  foto:()=>{if(!PIC){fotoPick();return}
    sheet(`<div class="psh"><h3>Profilbild</h3></div><button type="button" class="btn pri" data-a="fotopick">Neues Foto wählen</button><button type="button" class="btn" data-a="fotodel">Foto entfernen</button>`)},
  fotopick:()=>fotoPick(),
  fotodel:()=>{const old=PIC;sheet('');setPic('');touch('pic',150);render();toast('Foto entfernt',()=>{setPic(old);touch('pic',150);render()})},
  fotosave:()=>{const f=UI.page;let u='';try{u=fotoCut(f)}catch(e){console.error(e)}if(!/^data:image\/jpeg;base64,/.test(u)){toast('Das hat nicht geklappt. Nimm ein anderes Foto.');return}
    setPic(u);touch('pic',150);back();URL.revokeObjectURL(f.url);toast('Profilbild gesichert')}});
