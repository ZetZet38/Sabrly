// Erzeugt die beiden Zeichenketten LANDZ und WMM in dev/src/js/kompass-daten.js. Nur nötig, wenn es ein neues Magnetfeld-Modell gibt (Ende 2029).
// In einem leeren Ordner: npm i topojson-client world-atlas geomagnetism && node <Pfad>/dev/kompass/daten.cjs  → land.txt, wmm.txt
const N=process.cwd()+'/node_modules/',t=require(N+'topojson-client'),w=require(N+'world-atlas/land-110m.json'),fs=require('fs');
const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#%()*+,-./:;=?@[]^_{|}~',H=(A.length-1)>>1;
const f=t.feature(w,w.objects.land),G=f.type==='FeatureCollection'?f.features.map(x=>x.geometry):[f.geometry];
const dp=(P,e)=>{if(P.length<3)return P;const [a,b]=[P[0],P[P.length-1]],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);let m=0,k=0;for(let i=1;i<P.length-1;i++){const d=L?Math.abs((P[i][0]-a[0])*dy-(P[i][1]-a[1])*dx)/L:Math.hypot(P[i][0]-a[0],P[i][1]-a[1]);if(d>m){m=d;k=i}}return m<=e?[a,b]:[...dp(P.slice(0,k+1),e).slice(0,-1),...dp(P.slice(k),e)]};
let out=[],n=0;for(const g of G)for(const P of g.type==='Polygon'?[g.coordinates]:g.coordinates)for(const r0 of P){let o=0;const r=r0.map(([x,y],i)=>{if(i){const d=x-r0[i-1][0];o+=d>180?-360:d<-180?360:0}return [x+o,y]}); // über die Datumsgrenze hinweg weiterzählen
 const la=r.map(p=>p[1]);if(Math.max(...la)<-60)continue;let ar=0;for(let i=0;i<r.length-1;i++)ar+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];if(Math.abs(ar/2)*Math.cos(la[0]*Math.PI/180)<1.2)continue;
 const h=r.length>>1,q=[...dp(r.slice(0,h+1),.22).slice(0,-1),...dp(r.slice(h),.22)].map(([x,y])=>[Math.round(x*10),Math.round(y*10)]);
 // Startpunkt absolut (4 Zeichen), dann Schritte, höchstens ±H je Zeichenpaar
 const c=v=>A[Math.floor(v/A.length)]+A[v%A.length];let s=c(q[0][0]+1800)+c(q[0][1]+900),[X,Y]=q[0];n++;
 for(const [x,y] of q.slice(1,-1)){const k=Math.max(1,Math.ceil(Math.max(Math.abs(x-X),Math.abs(y-Y))/H)),x0=X,y0=Y;for(let i=1;i<=k;i++){const a=Math.round(x0+(x-x0)*i/k),b=Math.round(y0+(y-y0)*i/k);if(a===X&&b===Y)continue;s+=A[a-X+H]+A[b-Y+H];X=a;Y=b;n++}}
 out.push(s)}
fs.writeFileSync('land.txt',out.join(' '));console.log('Alphabet',A.length,'Ringe',out.length,'Punkte',n,'Zeichen',out.join(' ').length);
const m=JSON.parse(fs.readFileSync(N+'geomagnetism/data/wmm-2025.json'));console.log(Object.keys(m),m.epoch,m.name,m.start_date,m.end_date,m.main_field_coeff_g.length,m.secular_var_coeff_g.length);
// je Grad n, Ordnung k: g h gt ht
const L=[];for(let i=1;i<m.main_field_coeff_g.length;i++)L.push([m.main_field_coeff_g[i],m.main_field_coeff_h[i]||0,m.secular_var_coeff_g[i]||0,m.secular_var_coeff_h[i]||0]);
fs.writeFileSync('wmm.txt',L.flat().map(x=>Math.round(x*10)).join(' '));console.log('WMM',L.length,'Zeichen',fs.statSync('wmm.txt').size)
