/* ---------- Barcode-Scanner (EAN-13, EAN-8) ----------
   Safari auf dem iPhone kann Barcodes nicht von selbst lesen (BarcodeDetector ist abgeschaltet), darum die freie Bibliothek
   zxing-wasm aus scanner/. Sie wird erst beim Scannen geladen. Die Kamera startet nur nach einem Tipp, geht nach dem Treffer,
   beim Verlassen der Seite und im Hintergrund sofort aus. Kein Bild verlässt das Handy. */
let zxP=null;
function zxLoad(){if(!zxP)zxP=new Promise((ok,no)=>{if(window.ZXingWASM)return ok(ZXingWASM);const s=document.createElement('script');s.src='scanner/zxing-3.1.9.js';s.onload=()=>ok(window.ZXingWASM);s.onerror=()=>{s.remove();no(Error('scanner'))};document.head.append(s)})
    .then(async Z=>{await Z.prepareZXingModule({overrides:{locateFile:p=>p.endsWith('.wasm')?new URL('scanner/zxing-3.1.9.wasm',location.href).href:p},fireImmediately:true});return Z}).catch(e=>{zxP=null;throw e});return zxP}
async function zxRead(img,extra){const Z=await zxLoad(),R=await Z.readBarcodes(img,{formats:['EAN13','EAN8'],tryHarder:true,tryRotate:true,tryInvert:false,maxNumberOfSymbols:2,...extra});
  for(const r of R){const c=eanNorm(r.text);if(r.isValid!==false&&eanOk(c))return c}return null}

// SC = laufende Kamera: {video, stream, track, last, n, torch}
let SC=null,scRun=0;
const scLive=()=>!!(SC&&SC.stream);
function scStop(){scRun++;const s=SC;SC=null;if(!s)return;clearTimeout(s.t);clearTimeout(s.h);if(s.stream)s.stream.getTracks().forEach(t=>t.stop());if(s.video){s.video.pause();s.video.srcObject=null;s.video.remove()}}
const SCERR={NotAllowedError:'nein',SecurityError:'nein',NotFoundError:'keine',OverconstrainedError:'keine',NotReadableError:'belegt',AbortError:'belegt'};
async function scStart(){scStop();const run=scRun,P=UI.page;if(!P||P.t!=='escan')return;P.st='start';P.err='';scPaint();
  const md=navigator.mediaDevices;if(!md||!md.getUserMedia){P.st='err';P.err='geht';scPaint();return}
  const lib=zxLoad().then(()=>'',()=>'netz');let stream;
  try{stream=await md.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}})}
  catch(e){if(run!==scRun)return;P.st='err';P.err=SCERR[e&&e.name]||'belegt';scPaint();return}
  if(run!==scRun||UI.page!==P||MODE==='auth'||document.hidden){stream.getTracks().forEach(t=>t.stop());if(run===scRun&&UI.page===P){P.st='pause';scPaint()}return}
  const track=stream.getVideoTracks()[0],v=document.createElement('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.autoplay=true;v.srcObject=stream;
  SC={stream,track,video:v,last:'',n:0,torch:false};track.addEventListener('ended',()=>{if(run===scRun&&SC)scPause()});
  // kleine Codes: neuere iPhones stellen erst ab etwa 15 cm scharf, mit Zoom passt der Code trotzdem groß ins Bild
  try{const c=track.getCapabilities?track.getCapabilities():{},a=[];if(c.zoom&&c.zoom.max>=2)a.push({zoom:Math.max(c.zoom.min||1,2)});if(Array.isArray(c.focusMode)&&c.focusMode.includes('continuous'))a.push({focusMode:'continuous'});if(a.length)track.applyConstraints({advanced:a}).catch(()=>{});SC.canTorch=!!c.torch}catch(e){}
  P.st='live';scPaint();try{await v.play()}catch(e){}
  const le=await lib;if(run!==scRun)return;if(le){scStop();P.st='err';P.err=le;scPaint();return}
  SC.h=setTimeout(()=>{const h=$('#sc-tip');if(h)h.textContent='Klappt es nicht? Geh etwas weiter weg, mach Licht an oder tipp die Nummer ein.'},9000);scLoop(run)}
const scCv=document.createElement('canvas'),SCG=[[1280,1],[1280,.62],[860,1]];
async function scLoop(run){if(run!==scRun||!SC)return;const v=SC.video,t0=performance.now();
  if(v.readyState>=2&&v.videoWidth){const box=v.parentElement&&v.parentElement.getBoundingClientRect(),W=v.videoWidth,H=v.videoHeight;
    // nur den sichtbaren Ausschnitt lesen, in voller Schärfe
    let w=W,h=H;if(box&&box.width&&box.height){const k=Math.max(box.width/W,box.height/H);w=Math.min(W,box.width/k);h=Math.min(H,box.height/k)}
    // abwechselnd ganzer Ausschnitt, Mitte in voller Schärfe und verkleinert: jede Größe liest andere Codes gut
    const [mx,part]=SCG[SC.i=((SC.i||0)+1)%SCG.length];w*=part;h*=part;const s=Math.min(1,mx/Math.max(w,h));scCv.width=Math.round(w*s);scCv.height=Math.round(h*s);const g=scCv.getContext('2d',{willReadFrequently:true});
    try{g.drawImage(v,(W-w)/2,(H-h)/2,w,h,0,0,scCv.width,scCv.height);const c=await zxRead(g.getImageData(0,0,scCv.width,scCv.height));if(run!==scRun||!SC)return;
      if(c){SC.n=SC.last===c?SC.n+1:1;SC.last=c;if(SC.n>=2)return scHit(c)}}catch(e){console.warn(e)}}
  if(run===scRun&&SC)SC.t=setTimeout(()=>scLoop(run),Math.max(20,110-(performance.now()-t0)))}
function scHit(c){const P=UI.page;scStop();if(!P||P.t!=='escan')return;P.st='ok';P.code=c;scPaint();setTimeout(()=>{if(UI.page===P)eCode(c,P)},RM()?120:420)}
// Hintergrund oder vom System beendet: Kamera aus, weiter geht es mit einem Tipp
function scPause(){if(!SC)return;scStop();const P=UI.page;if(P&&P.t==='escan'){P.st='pause';scPaint()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)scPause()});window.addEventListener('pagehide',scPause);
async function scPhoto(file){const P=UI.page;if(!file||!P||P.t!=='escan')return;scStop();P.st='foto';scPaint();const url=URL.createObjectURL(file);let c=null,err='bild';
  try{const im=new Image();im.src=url;await im.decode();const g=scCv.getContext('2d',{willReadFrequently:true}),M=Math.max(im.naturalWidth,im.naturalHeight);
    for(const [max,part] of [[1600,1],[1000,1],[1600,.5],[2000,1],[2600,1],[1400,.34],[2200,.5],[3200,1]]){if(c)break;const w0=im.naturalWidth*part,h0=im.naturalHeight*part,s=Math.min(1,max/(M*part));scCv.width=Math.round(w0*s);scCv.height=Math.round(h0*s);g.fillStyle='#fff';g.fillRect(0,0,scCv.width,scCv.height);
      g.drawImage(im,(im.naturalWidth-w0)/2,(im.naturalHeight-h0)/2,w0,h0,0,0,scCv.width,scCv.height);c=await zxRead(g.getImageData(0,0,scCv.width,scCv.height),{tryInvert:true})}}
  catch(e){err=e&&e.message==='scanner'?'netz':'bild'}finally{URL.revokeObjectURL(url)}
  if(UI.page!==P)return;if(c){P.st='ok';P.code=c;scPaint();setTimeout(()=>{if(UI.page===P)eCode(c,P)},300)}else{P.st='err';P.err=err;scPaint()}}

const SCTXT={
  nein:['Sabrly darf die Kamera noch nicht nutzen','<ol class="steps"><li>Sabrly ganz schließen und neu öffnen, dann beim Scannen „Erlauben“ tippen.</li><li>Kommt keine Frage: Einstellungen-App, „Apps“, „Safari“, „Kamera“, dort „Fragen“ oder „Erlauben“ wählen.</li></ol>'],
  keine:['Keine Kamera gefunden','Tipp die Nummer unter dem Barcode ein oder wähle ein Foto.'],
  belegt:['Die Kamera startet gerade nicht','Vielleicht nutzt sie eine andere App oder ein Anruf. Versuch es nochmal.'],
  geht:['Hier gibt es keinen Zugriff auf die Kamera','Tipp die Nummer unter dem Barcode ein oder wähle ein Foto.'],
  netz:['Der Scanner ist noch nicht geladen','Dafür braucht Sabrly einmal Internet. Die Nummer kannst du trotzdem eintippen.'],
  bild:['Auf dem Foto ist kein Barcode zu erkennen','Nimm ihn gerade, scharf und möglichst groß auf.']};
const scFrame='<svg class="sc-f" viewBox="0 0 260 130" fill="none" aria-hidden="true"><path d="M2 26V14A12 12 0 0 1 14 2h12M234 2h12a12 12 0 0 1 12 12v12M258 104v12a12 12 0 0 1-12 12h-12M26 128H14a12 12 0 0 1-12-12v-12"/></svg>';
function scStage(P){const e=P.st==='err'&&SCTXT[P.err];
  if(P.st==='ok')return `<div class="sc-ok">${ICO.check}<b class="num">${P.code}</b></div>`;
  if(e)return `<div class="sc-m"><b>${e[0]}</b><div class="hint">${e[1]}</div><button type="button" class="btn pri" data-a="scgo">Nochmal versuchen</button></div>`;
  if(P.st==='pause'||!P.st)return `<div class="sc-m"><button type="button" class="btn pri" data-a="scgo">${ICO.scan}Kamera starten</button></div>`;
  return `${scFrame}<span class="sc-tip" id="sc-tip" aria-live="polite">${P.st==='foto'?'Lese das Foto …':P.st==='start'?'Kamera startet …':'Halte den Barcode in den Rahmen'}</span>${SC&&SC.canTorch?`<button type="button" class="sc-l${SC.torch?' on':''}" data-a="sclicht" aria-label="Licht" aria-pressed="${!!SC.torch}">${ICO.bulb}</button>`:''}`}
// nur die Bühne neu zeichnen, das Videobild bleibt stehen
function scPaint(){const b=$('#sc');if(!b)return;const P=UI.page;b.className='sc st-'+(P.st||'neu');b.querySelector('.sc-in').innerHTML=scStage(P);if(SC&&SC.video&&SC.video.parentElement!==b)b.prepend(SC.video)}
function pEScan(){const P=UI.page;if(!P.nr)P.nr='';
  return `${topbar('Scannen')}
  <div class="sc st-${P.st||'neu'}" id="sc"><div class="sc-in">${scStage(P)}</div></div>
  <div class="fgroup"><label class="label" for="sc-nr">Nummer unter dem Barcode</label><div class="row" style="gap:9px"><input class="tinput num" id="sc-nr" data-scnr="1" value="${esc(P.nr)}" inputmode="numeric" autocomplete="off" maxlength="17" placeholder="z. B. 4008400402222" enterkeyhint="search"><button type="button" class="btn" data-a="scnr" style="flex:none">Suchen</button></div><span class="hint" id="sc-nre" aria-live="polite"></span></div>
  <label class="btn" for="sc-foto">${ICO.photo}Foto vom Barcode wählen</label><input type="file" id="sc-foto" accept="image/*" data-scfoto="1" class="vh">
  <span class="hint">Die Kamera läuft nur beim Scannen. Die Bilder bleiben auf deinem Handy.</span>`}
function scNr(){const P=UI.page,c=eanNorm(P.nr),h=$('#sc-nre'),n=String(P.nr).replace(/\D/g,'').length;if(eanOk(c)){scStop();eCode(c,P);return}
  if(h)h.textContent=!n?'Tipp die Zahlen unter den Strichen ein.':![8,12,13,14].includes(n)?`Das sind ${n} Ziffern. Ein Barcode hat 8 oder 13.`:'Eine Ziffer stimmt nicht. Vergleich sie nochmal.'}
Object.assign(ACT,{scgo:()=>scStart(),scnr:()=>scNr(),
  sclicht:()=>{if(!SC)return;SC.torch=!SC.torch;SC.track.applyConstraints({advanced:[{torch:SC.torch}]}).catch(()=>{});scPaint()}});
