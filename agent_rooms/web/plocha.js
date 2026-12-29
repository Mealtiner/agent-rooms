/* Agent Rooms: 3D plocha. Data dodává agent_rooms/sber.py (plocha-data.js); stránka je jen kreslí.
   3D knihovna je v three-plocha.js.

   Části souboru:
     1. příprava scény a pomůcky         7. vybavení místnosti, krabice PR
     2. společné vybavení a postava      8. stav stránky a rozmístění místností
     3. klubovna                         9. okna: komunikátor, deníky, karta, seznam, hledání
     4. motivy místností                10. příjem dat a obnova
     5. katalog kusů pro recepty        11. pohled, ovládání, vylepšení místnosti
     6. vybavení, které roste           12. krajina a vykreslovací smyčka

   Hodnoty z dat jdou do stránky jen přes textContent, nebo do innerHTML přes ues(). */
(()=>{'use strict';
const ues=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
// odkaz z dat smí vést jen na web přes https nebo do aplikace Claude
const adresaOk=u=>/^(https|claude):/i.test(u||'');
const {T,OrbitControls,RoundedBoxGeometry}=window.PL3D;
const o=document.getElementById('o'),det=document.getElementById('d'),klid=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=new T.WebGLRenderer({antialias:true,alpha:true});
document.getElementById('x').remove();
R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;o.prepend(R.domElement);
const S=new T.Scene(),K=new T.PerspectiveCamera(26,1,1,200);
S.add(new T.HemisphereLight(0xf3f7ff,0x9a8f80,1.7));
const sl=new T.DirectionalLight(0xfff0d8,2.9);sl.position.set(17,36,20);sl.castShadow=true;sl.shadow.mapSize.set(4096,4096);
Object.assign(sl.shadow.camera,{left:-25,right:25,top:32,bottom:-24,near:1,far:110});sl.shadow.bias=-.0004;sl.shadow.normalBias=.03;sl.shadow.radius=4;S.add(sl);

// ---------- pomůcky ----------
const mc={};const mat=(c,r=.75,e={})=>{const k=c+'|'+r+JSON.stringify(e);return mc[k]??=new T.MeshStandardMaterial({color:c,roughness:r,...e})};
const add=(p,g,m,x=0,y=0,z=0,s=true)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=s;q.receiveShadow=true;p.add(q);return q};
const B=(p,w,h,d,c,x,y,z,r=.75)=>add(p,new RoundedBoxGeometry(w,h,d,2,Math.min(.035,w/4,h/4,d/4)),c.isMaterial?c:mat(c,r),x,y+h/2,z);
const V=(p,r1,r2,h,c,x,y,z,r=.75)=>add(p,new T.CylinderGeometry(r1,r2,h,22),c.isMaterial?c:mat(c,r),x,y+h/2,z);
const O=(p,r,c,x,y,z,q=.75)=>add(p,new T.SphereGeometry(r,24,18),c.isMaterial?c:mat(c,q),x,y,z);
const G=(p,x=0,y=0,z=0,ry=0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;p.add(g);return g};
const rnd=(()=>{let s=7;return()=>(s=s*16807%2147483647)/2147483647})();
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const tm=(t,r=.85,e={})=>new T.MeshStandardMaterial({map:t,roughness:r,...e});
const obraz=(p,w,h,f,x,y,z,ry=0,ram='#6b4a2e')=>{const g=G(p,x,y,z,ry);if(z<-2.4)g.userData.st='z-';if(ram)B(g,w+.1,h+.1,.05,ram,0,-h/2-.05,0);const m=add(g,new T.PlaneGeometry(w,h),tm(tex(Math.round(w*256),Math.round(h*256),f)),0,0,.032,false);return g};
const prkna=(a,n=9)=>tex(1024,1024,(c,w,h)=>{const d=h/n;for(let i=0;i<n;i++){let x=-rnd()*400;while(x<w){const l=260+rnd()*260;c.fillStyle=a[Math.floor(rnd()*a.length)];c.fillRect(x,i*d,l,d);c.strokeStyle='rgba(60,35,15,.13)';for(let k=0;k<7;k++){const y=i*d+rnd()*d;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+l/3,y+5,x+l/1.5,y-5,x+l,y);c.stroke()}c.strokeStyle='rgba(40,22,8,.5)';c.strokeRect(x,i*d,l,d);x+=l}}});
const zrno=(z,a,n=9000,v=3)=>tex(768,768,(c,w,h)=>{c.fillStyle=z;c.fillRect(0,0,w,h);for(let i=0;i<n;i++){c.fillStyle=a[Math.floor(rnd()*a.length)];c.fillRect(rnd()*w,rnd()*h,v*rnd()+.6,v*2*rnd()+.6)}});
const dlazba=(z,s,n)=>tex(768,768,(c,w,h)=>{c.fillStyle=z;c.fillRect(0,0,w,h);c.strokeStyle=s;c.lineWidth=4;for(let i=0;i<=n;i++){c.beginPath();c.moveTo(i*w/n,0);c.lineTo(i*w/n,h);c.moveTo(0,i*h/n);c.lineTo(w,i*h/n);c.stroke()}});

// ---------- společné vybavení ----------
const H=2.7;
function kostra(p,podl,ste,lista='#f4f1ea',W=6,L=5){
  const h=W/2,z0=-2.5,zs=z0+L/2,n=mat('#777');
  B(p,W+.3,.22,L+.3,'#8b8f94',-.05,-.24,zs-.05);
  add(p,new T.BoxGeometry(W,.04,L),[n,n,podl,n,n,n],0,-.02,zs);
  const ma=m=>m.isMaterial?m:mat(m,.95);const [z,l]=Array.isArray(ste)?ste:[ste,ste];
  // čtyři stěny; které jsou vidět, rozhoduje pohled (viz steny ve smyčce)
  const z1=z0+L,st=(m,k,stin)=>{m.userData.st=k;m.castShadow=stin;return m};
  for(const[k,zz]of[['z-',z0-.07],['z+',z1+.07]]){st(add(p,new T.BoxGeometry(W+.28,H,.14),ma(z),0,H/2,zz),k,k==='z-');st(B(p,W+.3,.07,.18,'#fbfaf7',0,H,zz),k,k==='z-')}
  for(const[k,xx]of[['x-',-h-.07],['x+',h+.07]]){st(add(p,new T.BoxGeometry(.14,H,L),ma(l),xx,H/2,zs),k,k==='x-');st(B(p,.18,.07,L+.1,'#fbfaf7',xx,H,zs),k,k==='x-')}
  if(lista){const d=G(p,-h+1.3,0,z1-.03);d.userData.st='z+';B(d,1.12,2.12,.06,'#fbfaf7',0,0,.01);B(d,.94,2.0,.07,'#8a6140',0,0,-.01);for(const y of[.25,1.12])B(d,.62,.68,.03,'#9c7150',0,y,-.045);O(d,.04,'#d9b25a',.36,.98,-.07,.3);okno(p,zs+.2,h-.02,'x+');
   st(B(p,W,.12,.04,lista,0,0,z1-.02),'z+');st(B(p,.04,.12,L,lista,h-.02,0,zs),'x+')}
  if(lista){st(B(p,W,.12,.04,lista,0,0,-2.48),'z-');st(B(p,.04,.12,L,lista,-h+.02,0,zs),'x-')}
}
const okno=(p,z=0,x=-2.98,k='x-')=>{const g=G(p,x,1.0,z,k==='x-'?Math.PI/2:-Math.PI/2);g.userData.st=k;B(g,1.5,1.3,.06,'#fff',0,0,0);add(g,new T.PlaneGeometry(1.32,1.12),tm(tex(256,220,(c,w,h)=>{const q=c.createLinearGradient(0,0,0,h);q.addColorStop(0,'#8fc4ee');q.addColorStop(1,'#e6f3fb');c.fillStyle=q;c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.85)';for(const[x,y,r]of[[60,70,22],[86,62,28],[116,72,20],[180,110,18],[202,104,22]]){c.beginPath();c.arc(x,y,r,0,7);c.fill()}c.fillStyle='#7fae6b';c.beginPath();c.moveTo(0,h);c.lineTo(0,185);c.quadraticCurveTo(80,150,160,185);c.quadraticCurveTo(220,200,w,170);c.lineTo(w,h);c.fill()}),.3,{emissive:0xffffff,emissiveIntensity:.12}),0,.65,.04,false);B(g,.05,1.2,.05,'#fff',0,.05,.03);B(g,1.6,.06,.22,'#f3f0ea',0,-.07,.08)};
const kytka=(p,x,z,s=1)=>{const g=G(p,x,0,z);g.scale.setScalar(s);V(g,.2,.14,.32,'#b9603c',0,0,0);V(g,.17,.17,.03,'#3b2a1e',0,.3,0);for(let i=0;i<15;i++){const a=i*2.4,l=add(g,new T.SphereGeometry(.2,10,8),mat(i%2?'#3f7d43':'#549a55',.7),Math.cos(a)*.17,.52+(i%5)*.13,Math.sin(a)*.17);l.scale.set(.36,1.05,.12);l.rotation.set(Math.sin(a)*.65,-a,Math.cos(a)*-.65)}};
const police=(p,x,z,ry,b='#8a5f3c')=>{const g=G(p,x,0,z,ry);B(g,1.5,2,.06,b,0,0,-.16);for(const s of[-.74,.74])B(g,.05,2,.36,b,s,0,0);const ba=['#a33b32','#2f5f8a','#d9a441','#3f7353','#6d4a7c','#d8d2c4','#c46a3a'];for(let i=0;i<5;i++){B(g,1.46,.04,.36,b,0,i*.48,0);if(i<4){let k=-.68;while(k<.55){const w=.05+rnd()*.05,h=.25+rnd()*.13;if(rnd()>.12)B(g,w,h,.22,ba[Math.floor(rnd()*7)],k+w/2,i*.48+.04,.02);k+=w+.006}}}};
const kod=tex(256,160,(c,w,h)=>{c.fillStyle='#18222e';c.fillRect(0,0,w,h);const a=['#7cc7ff','#9be08f','#ffcf7a','#e8a3d0','#cfd8e3'];for(let i=0;i<12;i++){let x=12+(i%4)*10;for(let k=0;k<4;k++){const l=14+rnd()*40;c.fillStyle=a[Math.floor(rnd()*5)];c.fillRect(x,10+i*12,l,5);x+=l+7}}});
const NB={claude:'#d97348',chatgpt:'#22272c'},NN={claude:'Claude',chatgpt:'ChatGPT'};
function stul(p,d='#b98a5a',lampa=true,ai='claude',vyp=false){
  B(p,1.5,.06,.78,d,0,.74,.72,.5);for(const x of[-.68,.68])for(const z of[.4,1.04])B(p,.06,.74,.06,'#4a4f55',x,0,z,.4);
  B(p,.52,.02,.34,'#a9afb6',0,.8,.62,.3);B(p,.44,.006,.15,'#30353b',0,.82,.56);
  const e=G(p,0,.81,.79);e.rotation.x=.28;B(e,.52,.36,.02,'#c9ced4',0,0,0,.3);const zn=V(e,.075,.075,.008,NB[ai],0,.18,.014,.4);zn.rotation.x=Math.PI/2;const q=add(e,new T.PlaneGeometry(.47,.3),vyp?mat('#0d1115',.3):new T.MeshBasicMaterial({map:kod}),0,.18,-.013,false);q.rotation.y=Math.PI;
  V(p,.05,.045,.11,'#f4f4f0',.42,.8,.52);B(p,.24,.015,.32,'#fff',-.46,.8,.68);
  if(lampa){V(p,.09,.1,.02,'#2d3338',-.58,.8,.94);const r=V(p,.012,.012,.42,'#2d3338',-.58,.8,.94);V(p,.05,.13,.13,'#e0b13e',-.5,1.17,.9,.5)}
}
const zidle=(p,c='#3b4650')=>{B(p,.5,.08,.48,c,0,.44,0,.9);B(p,.48,.55,.07,c,0,.56,-.25,.9);V(p,.03,.03,.36,'#777d84',0,.08,0,.3);for(let i=0;i<5;i++){const n=G(p,0,.03,0,i*1.257);B(n,.05,.05,.3,'#3a3f45',0,0,.15,.4)}};

// ---------- postava ----------
function clovek(p,a){
  const g=G(p,a.x,0,a.z,a.ry||0),t=G(g),kuze=mat(a.kuze||'#e3b08d',.6),tri=mat(a.triko,.9),kal=mat(a.kalhoty||'#34495e',.9),vl=mat(a.vlasy,.85);
  const sed=!['stoj','chodi','fotbal','povida'].includes(a.p),y=sed?(a.vys||.5):.86;t.position.y=y;
  const kon=(par,r,l,m)=>add(par,new T.CapsuleGeometry(r,l,6,14),m,0,-l/2-r*.5,0);
  const tr=add(t,new T.CapsuleGeometry(.165,.3,8,20),tri,0,.33,0);tr.scale.set(1.14,1,.76);
  add(t,new T.CapsuleGeometry(.15,.06,6,16),kal,0,.06,0).scale.set(1.12,.8,.85);
  V(t,.055,.065,.1,kuze,0,.56,0);const hl=G(t,0,.76,0);O(hl,.15,kuze,0,0,0).scale.set(.93,1.1,.98);
  const vv=add(hl,new T.SphereGeometry(.163,24,16,0,Math.PI*2,0,Math.PI*.52),vl,0,.03,-.018);vv.rotation.x=-.32;
  if(a.zena){const d=add(hl,new T.CapsuleGeometry(.12,.16,6,16),vl,0,-.08,-.085);d.scale.set(1.15,1,.55)}
  if(a.vousy){const d=O(hl,.105,vl,0,-.085,.055);d.scale.set(1,.72,.85)}
  for(const s of[-1,1]){O(hl,.022,'#fff',s*.053,.012,.133,.3);O(hl,.0125,'#25303a',s*.053,.012,.151,.2);B(hl,.05,.011,.012,vl,s*.053,.052,.143);O(hl,.03,kuze,s*.14,0,0).scale.set(.5,1,.8)}
  O(hl,.02,kuze,0,-.022,.152);const us=B(hl,.05,.01,.008,'#a5524a',0,-.073,.138);
  if(a.bryle)for(const s of[-1,1])add(hl,new T.TorusGeometry(.036,.006,6,20),mat('#22282e',.3),s*.053,.012,.152);
  if(a.klobouk){V(hl,.27,.27,.018,'#9a7a4c',0,.1,-.01);V(hl,.12,.155,.13,'#9a7a4c',0,.11,-.01);V(hl,.157,.16,.03,'#5a3d22',0,.115,-.01)}
  const nohy=[],ruce=[];
  for(const s of[-1,1]){
    const n=G(t,s*.095,.04,0),k=G(n,0,-.4,0);kon(n,.075,.28,kal);kon(k,.062,.28,kal);B(k,.12,.09,.25,a.boty||'#3a2c22',0,-.46,.05);
    if(sed){n.rotation.x=-1.45;k.rotation.x=1.42}nohy.push([n,k]);
    const r=G(t,s*.215,.5,0),l=G(r,0,-.27,0);kon(r,.055,.18,tri);kon(l,.044,.16,a.kratky?kuze:tri);O(l,.053,kuze,0,-.27,0);
    r.rotation.z=s*.12;ruce.push([r,l,s]);
  }
  if(a.p==='pise')for(const[r,l,s]of ruce){r.rotation.x=-.75;l.rotation.x=-.75;l.rotation.z=-s*.28}
  if(a.p==='odpociva')for(const[r,l]of ruce){r.rotation.x=-.45;l.rotation.x=-.7}
  if(a.p==='chodi'||a.p==='fotbal')for(const[r,l]of ruce){r.rotation.x=a.p==='fotbal'?-.7:0;l.rotation.x=-.45}
  if(a.karty){const k=G(ruce[1][1],-.06,-.33,.06);k.rotation.set(1.2,.2,0);for(let i=0;i<4;i++){const c=B(k,.075,.115,.004,i%2?'#fff':'#f6efe0',(i-1.5)*.035,0,i*.004);c.rotation.z=(1.5-i)*.17}}
  if(a.kniha){const k=G(t,0,.2,.42);k.rotation.x=-.75;for(const x of[-1,1]){const l=B(k,.17,.24,.02,'#fdfaf0',x*.085,0,0);l.rotation.y=-x*.25;B(k,.18,.25,.012,'#8e2f2a',x*.088,-.005,-.016).rotation.y=-x*.25}}
  if(a.p==='stoj'){ruce[0][0].rotation.z=2.75;ruce[0][1].rotation.z=-.2;ruce[1][0].rotation.x=-.1}
  if(a.hrnek){const h=V(ruce[1][1],.045,.04,.1,a.hrnek,0,-.32,.06);h.rotation.x=1.15}
  const kr=add(g,new T.RingGeometry(.34,.41,40),new T.MeshBasicMaterial({color:{pr:0x1f9d63,ce:0xf0a51f,vo:0x8a949e,st:0xcf3f36}[a.s],transparent:true,opacity:.9}),0,.03,0,false);kr.rotation.x=-Math.PI/2;
  const zas=add(g,new T.CylinderGeometry(.42,.42,1.8,8),new T.MeshBasicMaterial({visible:false}),0,.9,0,false);
  g.userData={t,hl,ruce,nohy,y,kr,zas,f:rnd()*6};return g;
}

// ---------- klubovna ----------
const plamen=[];
const ohen=(p,x,z,s=1)=>{const g=G(p,x,0,z);g.scale.setScalar(s);for(let i=0;i<9;i++){const a=i*.698;O(g,.1,i%2?'#85878a':'#6d6f73',Math.cos(a)*.38,.05,Math.sin(a)*.38,1)}for(let i=0;i<4;i++){const n=G(g,0,.1,0,i*.8);const l=V(n,.045,.05,.6,'#5b3a22',0,-.3,0);l.position.y=0;l.rotation.z=1.4}for(const[r,h,c,X]of[[.17,.5,0xff7a1c,0],[.12,.36,0xffb52e,.07],[.08,.24,0xffef9a,-.03]]){const f=add(g,new T.ConeGeometry(r,h,14),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.88}),X,.14+h/2,X/2,false);plamen.push(f)}const w=new T.PointLight(0xff8a34,5,4.5,1.8);w.position.set(0,.6,0);g.add(w);plamen.push(w)};
const postavKlubovnu=p=>{
  const W=14.2,L=6.2,h=W/2;
  kostra(p,tm(prkna(['#8e5f3a','#9a6941','#835532','#a5734a'],12)),'#e3c9a0','#7a5233',W,L);okno(p,.2,-h+.02);okno(p,2.2,-h+.02);
  const kob=(r,x,z,b)=>add(p,new T.CylinderGeometry(r,r,.03,48),tm(tex(512,512,(c)=>{b.forEach((q,i)=>{c.fillStyle=q;c.beginPath();c.arc(256,256,256-i*36,0,7);c.fill()})}),1),x,.02,z,false);
  // krb, pohovka, povídání
  const kb=G(p,-4.6,0,-2.2),ci=tm(tex(512,512,(c,w,H)=>{c.fillStyle='#cbb9a6';c.fillRect(0,0,w,H);for(let r=0;r<12;r++)for(let i=-1;i<7;i++){c.fillStyle=['#a5523c','#b35f45','#964632','#ad5840'][Math.floor(rnd()*4)];c.fillRect(i*86+(r%2)*43+3,r*43+3,80,37)}}),.95);
  B(kb,1.9,1.15,.55,ci,0,0,0);B(kb,1.15,1.6,.4,ci,0,1.15,-.05);B(kb,2.15,.1,.68,'#6b452a',0,1.12,.04);B(kb,1.05,.76,.02,'#1c1512',0,.08,.28);const w=G(kb,0,.05,.4);w.scale.setScalar(.78);ohen(w,0,0,.9);V(kb,.05,.05,.2,'#d9a441',-.7,1.22,.1);V(kb,.07,.09,.18,'#2f7f8a',.65,1.22,.1);
  kob(1.7,-4.4,.75,['#8e2f2a','#e4cfa2','#2f5a66','#c4703a','#e4cfa2','#8e2f2a']);
  const sed=(x,z,ry,s,c)=>{const g=G(p,x,0,z,ry);B(g,s,.3,.85,c,0,.12,0,.95);B(g,s,.62,.24,c,0,.36,-.38,.95);for(const a of[-1,1])B(g,.2,.5,.85,c,a*(s/2+.05),.12,0,.95);const n=Math.max(1,Math.round(s/.8));for(let i=0;i<n;i++)B(g,s/n-.03,.13,.6,new T.Color(c).offsetHSL(0,0,.05).getStyle(),-s/2+s/n*(i+.5),.38,.1,.95)};
  sed(-5.9,.9,1.45,2.0,'#3f6b62');sed(-2.75,.35,-1.0,.8,'#b5642f');
  V(p,.5,.5,.06,'#a87547',-4.35,.4,.85,.45);V(p,.06,.2,.4,'#6b452a',-4.35,0,.85);V(p,.05,.045,.11,'#fff',-4.15,.46,1.0);B(p,.3,.04,.22,'#2f5f8a',-4.5,.46,.75);
  const l=G(p,-6.5,0,-1.5);V(l,.17,.19,.04,'#3b2a1e',0,0,0);V(l,.02,.02,1.5,'#3b2a1e',0,0,0);V(l,.16,.29,.32,new T.MeshStandardMaterial({color:'#ffe3a8',emissive:'#ffb950',emissiveIntensity:.7}),0,1.45,0);const pl=new T.PointLight(0xffc173,3,4,1.8);pl.position.set(0,1.4,.1);l.add(pl);
  // karetní stůl
  kob(1.75,.15,.75,['#2f4a5e','#d9c79c','#2f4a5e','#3c6079']);
  V(p,.78,.78,.07,'#6b452a',.15,.7,.75,.5);V(p,.7,.7,.012,'#2f7a50',.15,.77,.75,.95);V(p,.07,.3,.7,'#4a2f1c',.15,0,.75);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;zidle(G(p,.15+Math.sin(a)*1.12,0,.75+Math.cos(a)*1.12,a+Math.PI),'#7a4a2c')}
  B(p,.09,.03,.13,'#a33b32',.15,.782,.72);B(p,.08,.006,.12,'#fff',.3,.782,.85);for(let i=0;i<4;i++){const c=B(p,.08,.006,.12,'#fff',0,.79,0);karty.push([c,i,.15,.75])}
  for(const[x,z,c]of[[-.25,.45,'#d9a441'],[.5,1.15,'#c9483c']])for(let i=0;i<4;i++)V(p,.045,.045,.012,c,x,.782+i*.013,z,.5);
  // stolní fotbal
  const f=G(p,4.0,0,.75);B(f,1.5,.32,.85,'#7d4d2b',0,.62,0,.5);B(f,1.36,.012,.71,'#3f9a55',0,.93,0,.9);B(f,.012,.004,.7,'#fff',0,.943,0);for(const x of[-.66,.66])for(const z of[-.34,.34])B(f,.09,.62,.09,'#5b3620',x,0,z);for(const[a,b,c,d]of[[1.5,.05,0,.41],[1.5,.05,0,-.41]])B(f,a,.1,b,'#8f5a34',c,.92,d);for(const x of[-.73,.73])B(f,.05,.1,.85,'#8f5a34',x,.92,0);
  for(let i=0;i<4;i++){const t=G(f,-.45+i*.3,1.0,0);const y=V(t,.012,.012,1.25,'#cfd5da',0,0,0,.25);y.rotation.x=Math.PI/2;y.position.y=0;for(const z of[-.2,0,.2]){B(t,.035,.13,.05,i%2?'#c9382e':'#2f6fc9',0,-.09,z)}V(t,.03,.03,.12,'#22272c',0,0,0).position.set(0,0,i%2?.66:-.66);t.children.at(-1).rotation.x=Math.PI/2;tyce.push([t,i])}
  const mi=O(f,.025,'#fff',0,.965,0,.4);tyce.push([mi,-1]);
  // kávový koutek
  const k=G(p,5.6,0,-2.1);B(k,2.2,.9,.6,'#7a5233',0,0,0);B(k,2.3,.06,.7,'#e8e0d2',0,.9,0,.4);B(k,.42,.5,.4,'#2b3036',-.55,.96,-.05,.35);B(k,.3,.05,.2,'#aeb6bd',-.55,1.02,.17,.3);O(k,.018,'#46e08a',-.4,1.36,.16);for(let i=0;i<4;i++)V(k,.05,.045,.1,['#fff','#c9483c','#2f7fd1','#e0a92e'][i],.0+i*.15,.96,.1);V(k,.16,.1,.1,'#d9c79c',.8,.96,0);for(const[x,y,c]of[[.75,1.09,'#cf3f36'],[.86,1.1,'#e0a92e'],[.8,1.13,'#79a83e']])O(k,.06,c,x,y,.02,.5);
  obraz(p,1.5,.75,(c,w,H)=>{c.fillStyle='#2c3136';c.fillRect(0,0,w,H);c.fillStyle='#f3efe4';c.font='34px "Bradley Hand","Segoe Print",cursive';c.fillText('Klubovna agentů',50,56);c.font='25px "Bradley Hand","Segoe Print",cursive';c.fillText('káva · karty · fotbálek',62,104);c.strokeStyle='#e0a92e';c.lineWidth=4;c.beginPath();c.arc(192,146,18,.2,2.9);c.stroke()},5.6,2.0,-2.46);
  police(p,-2.4,-2.2,0,'#6b452a');police(p,-.8,-2.2,0,'#6b452a');kytka(p,1.0,-2.0,1.1);kytka(p,6.5,3.1,1.1);kytka(p,-6.5,3.2,1.0);
  obraz(p,1.3,.85,(c,w,H)=>{c.fillStyle='#f4dcae';c.fillRect(0,0,w,H);c.fillStyle='#e58a3c';c.beginPath();c.arc(220,110,46,0,7);c.fill();[['#7fa08a',120],['#4f7d6a',155],['#2f5a50',185]].forEach(([b,y],i)=>{c.fillStyle=b;c.beginPath();c.moveTo(0,H);for(let x=0;x<=w;x+=12)c.lineTo(x,y+Math.sin(x/50+i*2)*16);c.lineTo(w,H);c.fill()})},2.6,1.85,-2.46);
  const vb=['#c9483c','#e0a92e','#2f7fd1','#3e9a63'];for(let i=0;i<34;i++){const x=-3.3+i*.3,q=new T.Shape();q.moveTo(-.1,0);q.lineTo(.1,0);q.lineTo(0,-.22);add(p,new T.ShapeGeometry(q),mat(vb[i%4],.9,{side:2}),x,2.58-Math.sin((i%11)/10*Math.PI)*.16,-2.44,false).userData.st='z-'}
};
const diody=[],karty=[],tyce=[];
// ---------- místnosti, které rostou podle práce ----------
// Motiv určuje sběr (obsah.py), každé vybavení má vlastní podmínku (vybaveni). Nic se negeneruje, jen skládá z hotových kusů.
const ozubene=(p,r,d,c,x,y,z,n=10)=>{const g=G(p,x,y,z);const a=add(g,new T.CylinderGeometry(r,r,d,26),mat(c,.5));a.rotation.x=Math.PI/2;for(let i=0;i<n;i++){const u=i/n*6.283,b=B(g,r*.32,r*.32,d*.9,c,Math.cos(u)*r,Math.sin(u)*r-r*.16,0,.5);b.rotation.z=u}add(g,new T.CylinderGeometry(r*.3,r*.3,d*1.1,16),mat('#2d3338',.5)).rotation.x=Math.PI/2;return g};
const svit=(c,i=1)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i,roughness:.4});
const sklo=c=>new T.MeshStandardMaterial({color:c,roughness:.12,transparent:true,opacity:.72});
const nohy4=(p,w,d,h,c)=>{for(const x of[-w/2,w/2])for(const z of[-d/2,d/2])B(p,.06,h,.06,c,x,0,z,.5)};
const bedna=(p,x,y,z,w,h,d,r=0,c='#c08f5c')=>{const e=G(p,x,y,z,r);B(e,w,h,d,c,0,0,0,.95);B(e,.08,h+.006,d+.006,'#e2c79a',0,0,0,.6);return e};
const MOTIV={
 skola:{podl:()=>tm(prkna(['#c79a62','#bd8f58','#d1a66f','#b58650'])),ste:'#f2e7c9',tab:'#24503f',kob:['#3f7353','#e4cfa2','#3f7353'],stul:'#a06c3e',
  A(g){B(g,.95,.8,.45,'#a06c3e',0,0,0);for(const x of[-.23,.23]){B(g,.42,.68,.02,'#b98352',x,.06,.23);O(g,.022,'#e8d6ac',x*.25,.42,.25)}V(g,.17,.19,.04,'#6b452a',.15,.8,0);V(g,.018,.018,.16,'#d9b25a',.15,.84,0,.3);const gl=add(g,new T.SphereGeometry(.25,26,18),tm(tex(512,256,(c,w,h)=>{c.fillStyle='#3f86bd';c.fillRect(0,0,w,h);c.fillStyle='#86ab5c';for(let i=0;i<16;i++){c.beginPath();c.ellipse(rnd()*w,50+rnd()*150,20+rnd()*42,14+rnd()*24,rnd()*3,0,7);c.fill()}}),.4),.15,1.23,0);gl.rotation.z=.4;B(g,.24,.2,.17,'#c9483c',-.3,.8,0)},
  B(g){B(g,2.0,.06,.42,'#d6ab74',0,.6,0,.5);nohy4(g,1.85,.32,.6,'#4f7d6a');for(const[x,c]of[[-.7,'#2f6fa8'],[-.25,'#fff'],[.2,'#d9a441']])B(g,.24,.04,.3,c,x,.66,0);O(g,.075,'#cf3f36',.7,.73,0,.35);V(g,.01,.01,.06,'#5b3a22',.7,.79,0);for(const x of[-.5,.5]){B(g,.36,.05,.34,'#d6ab74',x,.38,.48);B(g,.3,.38,.28,'#4f7d6a',x,0,.48)}},
  C(g){V(g,.2,.24,.5,'#8a5f3c',0,0,0);for(let i=0;i<5;i++){const r=V(g,.04,.04,.95,['#f3ead0','#dfe9f5','#f0d9c0'][i%3],Math.cos(i*1.26)*.1,.1,Math.sin(i*1.26)*.1,.9);r.rotation.set(Math.sin(i*1.26)*.14,0,-Math.cos(i*1.26)*.14)}}},
 veda:{podl:()=>tm(dlazba('#e6eaee','#c4ccd4',12),.4),ste:'#d5deea',tab:'#2c3e66',kob:['#2c3e66','#8fa8cf','#2c3e66'],stul:'#e4e8ec',
  A(g){for(let i=0;i<3;i++){const l=V(g,.022,.03,1.2,'#6b452a',Math.sin(i*2.09)*.22,0,Math.cos(i*2.09)*.22);l.rotation.set(-Math.cos(i*2.09)*.3,0,Math.sin(i*2.09)*.3)}O(g,.08,'#30373e',0,1.16,0);const t=G(g,0,1.24,0,.6);t.rotation.x=-.75;for(const[r,h,z,c]of[[.12,.6,.25,'#f2f4f6'],[.095,.4,-.2,'#d5dade'],[.135,.09,.54,'#c9a13e'],[.06,.14,-.44,'#30373e']]){const m=add(t,new T.CylinderGeometry(r,r,h,24),mat(c,.35),0,0,z);m.rotation.x=Math.PI/2}},
  B(g){B(g,2.1,.08,.5,'#f7f9fa',0,.72,0,.3);B(g,2.0,.72,.42,'#7f93a8',0,0,0,.6);[['#46b3a4',-.75],['#d9772e',-.45],['#8a62ad',.55],['#e0c02e',.8]].forEach(([c,x],i)=>{if(i%2){add(g,new T.ConeGeometry(.12,.24,20),sklo(c),x,.92,0);V(g,.03,.03,.12,sklo('#dfeaf0'),x,1.0,0)}else{add(g,new T.SphereGeometry(.1,20,14),sklo(c),x,.9,0);V(g,.03,.03,.16,sklo('#dfeaf0'),x,.96,0)}});B(g,.2,.05,.24,'#30373e',.05,.8,0);B(g,.05,.3,.06,'#30373e',.05,.84,-.08);const m=V(g,.045,.035,.24,'#e9edf0',.05,.96,.02,.3);m.rotation.x=.35},
  C(g){V(g,.2,.24,.62,'#8a99a8',0,0,0);const a=[[0,.86,0,'#c9483c',.11],[.19,.98,.05,'#2f7fd1',.08],[-.17,.98,.07,'#2f7fd1',.08],[.03,1.1,-.13,'#3e9a63',.09]];a.forEach(([x,y,z,c,r],i)=>{O(g,r,c,x,y,z,.3);if(i){const A=new T.Vector3(0,.86,0),b=new T.Vector3(x,y,z),m=add(g,new T.CylinderGeometry(.018,.018,A.distanceTo(b),8),mat('#dfe5ea',.4));m.position.copy(A).lerp(b,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(A).normalize())}})}},
 laborator:{podl:()=>tm(dlazba('#3b4452','#566274',10),.35),ste:'#c9d3e2',tab:'#1d2b44',kob:['#233252','#5ab4ff','#233252'],stul:'#dfe5ec',
  A(g){for(const x of[-.15,.15]){B(g,.17,.12,.32,'#3a4350',x,0,.03,.4);V(g,.05,.05,.3,'#aab4bf',x,.12,0,.3)}B(g,.6,.55,.38,'#eef2f6',0,.42,0,.3);const d=svit('#46e08a',.9);B(g,.22,.14,.02,'#1d2b44',0,.64,.195);add(g,new T.SphereGeometry(.03,10,8),d,-.05,.72,.21,false);add(g,new T.SphereGeometry(.03,10,8),svit('#ffc04a',.9),.05,.72,.21,false);V(g,.05,.05,.08,'#aab4bf',0,.97,0,.3);B(g,.46,.34,.34,'#eef2f6',0,1.05,0,.3);B(g,.38,.2,.02,'#16202e',0,1.12,.175,.2);for(const x of[-.09,.09])add(g,new T.SphereGeometry(.042,12,10),svit('#5ad0ff',1.2),x,1.22,.185,false);V(g,.012,.012,.16,'#aab4bf',0,1.39,0);add(g,new T.SphereGeometry(.035,10,8),svit('#ff6a5a',1),0,1.57,0,false);for(const s of[-1,1]){const r=V(g,.045,.045,.42,'#aab4bf',s*.36,.52,.06,.3);r.rotation.x=-.4;O(g,.065,'#3a4350',s*.36,.5,.17,.4)}},
  B(g){B(g,2.1,.75,.5,'#2c3645',0,0,0,.4);const k=B(g,2.0,.06,.5,'#46546a',0,.75,.02,.4);k.rotation.x=.18;for(let i=0;i<14;i++){const l=add(g,new T.SphereGeometry(.022,8,6),new T.MeshBasicMaterial({color:['#46e08a','#5ab4ff','#ffc04a'][i%3]}),-.85+i*.13,.86-(i%2)*.02,(i%2)*.16,false);diody.push([l,rnd()*9])}for(const x of[-.5,.5]){B(g,.7,.4,.04,'#10161f',x,.42,.25,.3);add(g,new T.PlaneGeometry(.62,.32),new T.MeshBasicMaterial({map:kod}),x,.62,.274,false)}},
  C(g){V(g,.27,.3,.12,'#46546a',0,0,0,.3);V(g,.2,.2,.95,sklo('#5ad0ff'),0,.12,0);V(g,.05,.05,.95,svit('#8fe4ff',1),0,.12,0);V(g,.27,.27,.1,'#46546a',0,1.07,0,.3)}},
 larp:{podl:()=>tm(dlazba('#8b8478','#6b655b',7),.95),ste:'#b7ab97',tab:'#5a2230',kob:['#7a1f2b','#d9a441','#7a1f2b'],stul:'#6b452a',
  A(g){B(g,1.2,.08,.4,'#5b3822',0,0,0);for(const x of[-.55,.55])B(g,.08,1.35,.08,'#5b3822',x,0,0);B(g,1.2,.08,.08,'#6b452a',0,1.0,0);for(const[x,c,d]of[[-.28,'#a3272f','#e0b13e'],[.28,'#2f5f8a','#e9edf0']]){const s=new T.Shape();s.moveTo(-.22,.28);s.lineTo(.22,.28);s.lineTo(.22,-.02);s.quadraticCurveTo(.18,-.24,0,-.34);s.quadraticCurveTo(-.18,-.24,-.22,-.02);const m=add(g,new T.ExtrudeGeometry(s,{depth:.04,bevelEnabled:false}),mat(c,.5),x,.72,.08);m.rotation.x=-.1;B(g,.06,.52,.012,d,x,.42,.13).rotation.x=-.1;B(g,.36,.06,.012,d,x,.76,.125).rotation.x=-.1}for(const x of[-.06,.06]){const m=B(g,.035,1.0,.015,'#cfd6dc',x,.12,.1,.2);m.rotation.z=x*2;B(g,.18,.035,.04,'#d9a441',x*1.9,1.1,.1,.4);V(g,.018,.018,.16,'#5b3822',x*2,1.13,.1)}},
  B(g){const t=G(g,-.45);B(t,.95,.42,.5,'#7a4a2c',0,0,0);const v=add(t,new T.CylinderGeometry(.25,.25,.95,20,1,false,0,Math.PI),mat('#8a5634'),0,.42,-.05);v.rotation.set(-.5,0,Math.PI/2);for(const x of[-.36,.36])B(t,.06,.44,.52,'#d9a441',x,0,0,.4);for(let i=0;i<16;i++)V(t,.05,.05,.02,'#f0c23e',-.32+rnd()*.64,.42+rnd()*.05,-.02+rnd()*.22,.25);const s=G(g,.65);V(s,.26,.26,.7,'#8a5f3c',0,0,0);for(const y of[.08,.34,.58])V(s,.268,.268,.05,'#4a4f55',0,y,0,.4);V(s,.07,.05,.13,'#cfd6dc',.05,.7,.05,.3)},
  C(g){for(let i=0;i<3;i++){const l=V(g,.018,.018,.85,'#30373e',Math.sin(i*2.09)*.13,0,Math.cos(i*2.09)*.13);l.rotation.set(Math.cos(i*2.09)*.16,0,-Math.sin(i*2.09)*.16)}V(g,.2,.1,.16,'#30373e',0,.8,0,.5);for(const[r,h,c,x]of[[.13,.38,0xff7a1c,0],[.09,.27,0xffb52e,.05],[.06,.17,0xffef9a,-.02]]){const m=add(g,new T.ConeGeometry(r,h,14),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.9}),x,.93+h/2,x/2,false);plamen.push(m)}}},
 urad:{podl:()=>tm(prkna(['#8f7257','#9a7c60','#84684e'],12)),ste:'#dfe3d6',tab:'#3c5a4a',kob:['#3c5a4a','#c9b98c','#3c5a4a'],stul:'#7a5637',
  A(g){for(const x of[-.31,.31]){B(g,.58,1.35,.5,'#8d9a92',x,0,0,.5);for(let i=0;i<4;i++){B(g,.52,.28,.02,'#a3afa8',x,.06+i*.32,.25,.5);B(g,.2,.03,.03,'#5b655f',x,.24+i*.32,.27,.3);B(g,.16,.07,.012,'#fff',x,.13+i*.32,.262)}}B(g,.4,.22,.3,'#c9b98c',-.3,1.35,0);for(let i=0;i<5;i++)B(g,.3,.025,.22,i%2?'#fff':'#f3e6c4',.3,1.35+i*.027,0)},
  B(g){B(g,2.1,.85,.4,'#8a633f',0,0,0);B(g,2.2,.06,.5,'#b58a5c',0,.85,0,.4);for(let k=0;k<3;k++)for(let i=0;i<3+k*2;i++){const m=B(g,.3,.02,.22,['#fff','#f3e6c4','#dfe9f5'][i%3],-.8+k*.42,.91+i*.022,0);m.rotation.y=(rnd()-.5)*.25}for(const[x,c]of[[.5,'#a3272f'],[.72,'#2f5f8a']]){V(g,.055,.06,.05,'#30373e',x,.91,0);V(g,.022,.03,.13,c,x,.96,0,.4);O(g,.035,c,x,1.1,0,.4)}},
  C(g){B(g,.62,.72,.55,'#4b545d',0,0,0,.35);B(g,.52,.6,.03,'#5d6873',0,.06,.27,.35);const k=G(g,.02,.38,.3);const t=add(k,new T.TorusGeometry(.1,.018,8,24),mat('#d9b25a',.3));for(let i=0;i<3;i++){const b=B(k,.022,.24,.02,'#d9b25a',0,-.12,0,.3);b.position.y=0;b.rotation.z=i*1.047}}},
 spolek:{podl:()=>tm(prkna(['#b98e63','#c39a70','#ad8258'])),ste:'#dbe6ee',tab:'#1f5f8b',kob:['#1f5f8b','#f0e4cc','#d9772e'],stul:'#b98a5a',
  A(g){for(const[x,b]of[[-.28,['#fff','#d2473d']],[.28,['#2f6fa8','#f0c23e']]]){V(g,.14,.17,.07,'#6b452a',x,0,0);V(g,.018,.018,1.95,'#d9b25a',x,.05,0,.3);O(g,.035,'#d9b25a',x,2.02,0,.3);const m=add(g,new T.PlaneGeometry(.62,.44,14,1),tm(tex(128,96,(c,w,h)=>{c.fillStyle=b[0];c.fillRect(0,0,w,h/2);c.fillStyle=b[1];c.fillRect(0,h/2,w,h/2)}),.9,{side:2}),x+.32*(x<0?-1:1),1.7,0);const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,Math.sin(a.getX(i)*11)*.045);m.geometry.computeVertexNormals()}},
  B(g){add(g,new T.CylinderGeometry(1,1,.06,40),mat('#a87547',.45),0,.62,.05).scale.set(1,1,.42);V(g,.07,.24,.6,'#6b452a',0,0,.05);for(let i=0;i<5;i++){const x=-.7+i*.35;V(g,.04,.035,.08,['#fff','#c9483c','#2f7fd1','#e0a92e','#3e9a63'][i],x,.65,.05+(i%2?.12:-.1));B(g,.16,.01,.2,'#fff',x+.1,.655,.05)}for(const x of[-.75,0,.75]){V(g,.17,.17,.06,'#d9772e',x,.38,.62);V(g,.03,.03,.38,'#4a4f55',x,0,.62)}},
  C(g){B(g,.5,.65,.42,'#f4f1ea',0,0,0,.5);B(g,.54,.05,.46,'#1f5f8b',0,.65,0,.5);B(g,.26,.012,.04,'#16202e',0,.701,0);const l=B(g,.18,.22,.012,'#fff',.02,.68,0);l.rotation.z=.12;B(g,.3,.2,.012,'#1f5f8b',0,.26,.212)}},
 obchod:{podl:()=>tm(dlazba('#ead9c0','#cdb794',9),.5),ste:'#f3dfcf',tab:'#a8442f',kob:['#a8442f','#f3e6c4','#a8442f'],stul:'#a06c3e',
  A(g){for(let i=0;i<4;i++)B(g,1.25,.05,.42,'#a87547',0,.08+i*.44,0);for(const x of[-.62,.62])B(g,.06,1.75,.44,'#8a5f3c',x,0,0);const b=['#c9483c','#e0a92e','#3e9a63','#2f7fd1','#d9772e','#8a62ad'];for(let k=0;k<3;k++)for(let i=0;i<6;i++)if(rnd()>.12)k%2?V(g,.07,.07,.22+rnd()*.08,b[(i+k)%6],-.48+i*.19,.13+k*.44,.02,.4):B(g,.15,.2+rnd()*.1,.24,b[(i*2+k)%6],-.48+i*.19,.13+k*.44,.02,.6)},
  B(g){B(g,2.1,.8,.45,'#c49a68',0,0,0);for(let i=0;i<7;i++)B(g,.27,.62,.02,i%2?'#a8442f':'#f7efe0',-.87+i*.29,.09,.235);B(g,2.2,.06,.55,'#8a5f3c',0,.8,0,.4);B(g,.4,.18,.32,'#3b434b',-.6,.86,0,.4);const k=B(g,.36,.03,.2,'#dfe5ea',-.6,1.05,.03,.4);k.rotation.x=.4;B(g,.24,.15,.03,'#16202e',-.6,1.08,-.1);V(g,.13,.13,.03,'#aeb6bd',.15,1.0,0,.3);V(g,.05,.09,.14,'#6d7780',.15,.86,0,.4);for(let i=0;i<4;i++)O(g,.07,['#cf3f36','#e0a92e','#79a83e','#cf3f36'][i],.6+(i%2)*.16,.93,(i>1?.08:-.08),.5)},
  C(g){B(g,.55,.04,.6,'#c9382e',0,.12,0,.4);for(const s of[-.23,.23]){const t=V(g,.02,.02,1.05,'#c9382e',s,.14,-.3,.4);t.rotation.x=-.12}B(g,.5,.03,.03,'#30373e',0,1.16,-.36);for(const s of[-.24,.24]){const w=add(g,new T.CylinderGeometry(.1,.1,.05,20),mat('#22272c'),s,.1,-.26);w.rotation.z=Math.PI/2}bedna(g,0,.16,.02,.48,.34,.42);bedna(g,.03,.5,.02,.36,.26,.32,.2)}},
 dilna:{podl:()=>tm(zrno('#a7abad',['#9a9ea1','#b4b8ba','#8f9497'],7000,3)),ste:'#dcd6c8',tab:'#3f5872',kob:['#30373e','#e0a92e','#30373e'],stul:'#b98a5a',
  A(g){B(g,1.3,1.25,.05,'#c9a878',0,.55,0);for(const x of[-.55,.55])B(g,.07,1.8,.07,'#7d5a3a',x,0,-.05);for(let i=0;i<5;i++){const x=-.48+i*.24;B(g,.05,.4,.04,i%2?'#b1372e':'#e0a92e',x,.75,.05);B(g,i%3?.14:.07,.13,.05,'#8b939b',x,1.13,.05,.3)}for(let i=0;i<4;i++)add(g,new T.TorusGeometry(.055+i*.012,.014,8,20),mat('#8b939b',.3),-.4+i*.27,1.56,.05)},
  B(g){B(g,2.1,.1,.55,'#c49a68',0,.7,0);nohy4(g,1.9,.42,.7,'#7d5a3a');B(g,1.9,.05,.45,'#94714a',0,.2,0);bedna(g,-.55,.25,0,.5,.3,.35,.1,'#2f6da8');B(g,.24,.16,.2,'#4b6a8a',-.75,.8,.08,.4);B(g,.1,.12,.2,'#4b6a8a',-.55,.8,.08,.4);const h=V(g,.012,.012,.3,'#cfd6dc',-.42,.8,.08,.3);h.rotation.z=1.57;h.position.y=.88;ozubene(g,.13,.06,'#d9a441',.2,.95,-.05);ozubene(g,.09,.06,'#8b939b',.43,.91,-.05,8);B(g,.3,.12,.08,'#e58a1f',.8,.86,.05,.5);B(g,.08,.18,.07,'#30373e',.86,.8,.05)},
  C(g){B(g,.6,.26,.32,'#c9382e',0,0,0,.4);B(g,.62,.05,.34,'#a32c24',0,.26,0,.4);const m=add(g,new T.TorusGeometry(.12,.016,8,20,Math.PI),mat('#cfd6dc',.3),0,.31,0);ozubene(g,.2,.09,'#5b7f9e',.02,.66,-.02,10);ozubene(g,.13,.09,'#d9a441',.28,.5,.12,8)}},
 tiskarna:{podl:()=>tm(prkna(['#a58a6d','#b09476','#9a7f62'],11)),ste:'#efe6da',tab:'#7b3f2c',kob:['#7b3f2c','#f0e4cc','#2f6f73'],stul:'#8a5f3c',
  A(g){for(const x of[-.5,.5])B(g,.1,1.25,.75,'#30373e',x,0,0,.4);B(g,1.0,.1,.8,'#4a4f55',0,.45,0,.4);for(const[y,r,c]of[[.75,.15,'#2f6f73'],[1.02,.12,'#c9483c']]){const v=add(g,new T.CylinderGeometry(r,r,.88,26),mat(c,.35),0,y,0);v.rotation.z=Math.PI/2}const l=add(g,new T.PlaneGeometry(.72,.6),mat('#fdfaf0',.9,{side:2}),0,.68,.42,false);l.rotation.x=-1.0;const k=add(g,new T.TorusGeometry(.24,.025,8,28),mat('#d9a441',.3),.6,.85,0);k.rotation.y=Math.PI/2;for(let i=0;i<4;i++){const q=B(g,.02,.46,.025,'#d9a441',.6,.62,0,.3);q.position.y=.85;q.rotation.x=i*.785}},
  B(g){for(let i=0;i<3;i++)B(g,2.0,.05,.18,'#b08a5e',0,.05,-.2+i*.2);for(let k=0;k<4;k++){const n=6+k*4;for(let i=0;i<n;i++)if(i%2===0||i===n-1){const m=B(g,.38,.035,.28,i===n-1?['#c9483c','#2f6f73','#e0a92e','#6d4a7c'][k]:'#fbf7ec',-.75+k*.5,.1+i*.033,0);m.rotation.y=(rnd()-.5)*.08}}},
  C(g){for(const[x,z,h,c]of[[-.16,0,.7,'#f7f1e2'],[.18,.1,.55,'#efe6d2'],[.05,-.26,.85,'#f7f1e2']]){V(g,.16,.16,h,c,x,0,z,.95);V(g,.05,.05,.01,'#8a633f',x,h,z)}}},
 studio:{podl:()=>tm(prkna(['#cdb08a','#c6a780','#d6ba95'],10)),ste:'#eceef2',tab:'#3d3f6b',kob:['#3d3f6b','#f0a78f','#f3e6c4'],stul:'#e9e2d6',
  A(g){for(const s of[-.32,.32]){const l=V(g,.022,.026,1.75,'#a87547',s,0,.05);l.rotation.z=-s*.22}const z=V(g,.022,.026,1.65,'#a87547',0,0,-.25);z.rotation.x=.16;B(g,.85,.05,.1,'#a87547',0,.55,.12);const p=G(g,0,1.08,.12);p.rotation.x=-.1;B(p,.95,.88,.03,'#fff',0,-.44,0);add(p,new T.PlaneGeometry(.9,.83),tm(tex(256,236,(c,w,h)=>{c.fillStyle='#fdfdfd';c.fillRect(0,0,w,h);c.fillStyle='#3d3f6b';c.fillRect(12,12,w-24,20);c.fillStyle='#f0a78f';c.fillRect(12,42,w-24,76);c.fillStyle='#cfd5e2';for(let i=0;i<3;i++)c.fillRect(12+i*80,130,70,52);c.fillStyle='#9aa3b5';for(let i=0;i<3;i++)c.fillRect(12,194+i*13,w-60-i*30,6)}),.9),0,0,.018,false)},
  B(g){B(g,2.0,.6,.42,'#f7f4ee',0,.08,0,.5);nohy4(g,1.8,.3,.08,'#a87547');for(const x of[-.66,0,.66])B(g,.6,.5,.02,'#e6dfd2',x,.13,.21);const b=['#c9483c','#e0a92e','#3e9a63','#2f7fd1','#6d4a7c','#f0a78f'];b.forEach((c,i)=>{const m=B(g,.11,.36,.01,c,-.62,.68,0);m.position.set(-.62+i*.028,.86,i*.012);m.rotation.z=.6-i*.2});V(g,.07,.06,.14,'#30373e',.05,.68,0);for(let i=0;i<5;i++){const m=V(g,.009,.009,.22,b[i],.05+(i-2)*.02,.74,0);m.rotation.z=(2-i)*.12}B(g,.5,.34,.03,'#22272c',.62,.76,-.05,.3);B(g,.16,.09,.12,'#aeb6bd',.62,.68,-.05,.3)},
  C(g){V(g,.17,.15,.45,'#3d3f6b',0,0,0);for(let i=0;i<5;i++){const m=V(g,.04,.04,.85,i%2?'#fdfaf0':'#cfe0f2',Math.cos(i*1.26)*.07,.08,Math.sin(i*1.26)*.07,.9);m.rotation.set(Math.sin(i*1.26)*.12,0,-Math.cos(i*1.26)*.12)}}},
 stavba:{podl:()=>tm(zrno('#b9a78c',['#a8967b','#c8b79c','#968569','#8f8f8b'],14000,3)),ste:'#e3ddd0',tab:'#d08a1c',kob:null,stul:'#c49a68',
  A(g){B(g,.7,.08,.5,'#30373e',0,.18,0);for(const s of[-.34,.34]){const w=add(g,new T.CylinderGeometry(.17,.17,.07,22),mat('#22272c'),s,.17,.2);w.rotation.z=Math.PI/2;B(g,.05,.65,.05,'#e58a1f',s,.2,0,.5)}const b=G(g,0,.95,0);b.rotation.x=.55;add(b,new T.CylinderGeometry(.2,.36,.42,26,1,true),mat('#e58a1f',.5,{side:2}),0,.2,0);add(b,new T.CylinderGeometry(.36,.24,.36,26),mat('#e58a1f',.5),0,-.18,0);const v=add(b,new T.TorusGeometry(.36,.02,8,28),mat('#30373e'),0,0,0);v.rotation.x=Math.PI/2},
  B(g){for(let r=0;r<5;r++)for(let i=0;i<8-r;i++)B(g,.25,.12,.2,['#b35f45','#a5523c','#c06b4e'][(i+r)%3],-.9+i*.265+(r%2)*.13,r*.13,0,.95);for(const x of[.75,1.0]){B(g,.24,.03,.24,'#d9541c',x,0,.32);add(g,new T.ConeGeometry(.1,.36,18),mat('#ee6a22',.6),x,.21,.32);add(g,new T.CylinderGeometry(.052,.068,.07,18),mat('#fff',.6),x,.24,.32)}},
  C(g){for(const x of[-.3,.3])B(g,.05,.7,.05,'#c49a68',x,0,0);for(const y of[.35,.55])for(let i=0;i<6;i++)B(g,.13,.12,.04,i%2?'#fff':'#cf3f36',-.32+i*.13,y,.03);const h=add(g,new T.SphereGeometry(.15,22,12,0,6.283,0,1.57),mat('#f0c23e',.4),.12,.72,0);h.scale.set(1,.9,1.2);V(g,.19,.19,.02,'#f0c23e',.12,.71,.03,.4)}},
 kancelar:{podl:d=>{const b=BARVY[otisk(d.id)%6];return tm(zrno(new T.Color(b).lerp(new T.Color('#9a9a9a'),.35).getStyle(),[b,'#8b8f94',new T.Color(b).lerp(new T.Color('#fff'),.6).getStyle()],9000,3))},ste:d=>new T.Color(BARVY[otisk(d.id)%6]).lerp(new T.Color('#ffffff'),.72).getStyle(),tab:d=>BARVY[otisk(d.id)%6],kob:null,
  A(g){B(g,.95,.95,.45,'#d9d3c6',0,0,0);for(const x of[-.23,.23])for(let i=0;i<3;i++){B(g,.42,.26,.02,'#c9c2b3',x,.06+i*.3,.23);B(g,.14,.03,.03,'#7d848b',x,.21+i*.3,.25,.3)}B(g,.5,.28,.34,'#3b434b',-.12,.95,0,.4);B(g,.3,.02,.24,'#fff',-.12,1.23,.05)},
  B(g){B(g,1.7,.28,.6,'#5f7f95',0,.12,.08,.95);B(g,1.7,.52,.18,'#5f7f95',0,.32,-.18,.95);for(const x of[-.88,.88])B(g,.16,.45,.62,'#54718a',x,.12,.07,.95);for(const x of[-.42,.42])B(g,.78,.12,.5,'#7394ab',x,.38,.12,.95);B(g,.3,.28,.1,'#e0a92e',-.6,.48,-.02,.95).rotation.x=-.25},
  C(g){B(g,.36,.8,.36,'#e9edf0',0,0,0,.4);V(g,.15,.15,.36,sklo('#7cc3ee'),0,.86,0);V(g,.08,.1,.07,'#e9edf0',0,.8,0,.4);for(const[x,c]of[[-.07,'#2f7fd1'],[.07,'#cf3f36']])B(g,.05,.06,.05,c,x,.6,.19)}}
};
// ---------- katalog kusů pro recepty místností (názvy a místa drží vzhled.py) ----------
// místo a: vysoký kus vlevo vzadu, b: široký vzadu uprostřed, c: malý u levé stěny, d: drobnost vlevo vpředu
const lez=(m,osa='x')=>{m.rotation[osa==='x'?'z':'x']=Math.PI/2;return m};
const kufr=(p,x,y,z,w,h,d,c,r=0)=>{const g=G(p,x,y,z,r);B(g,w,h,d,c,0,0,0,.6);for(const s of[-.28,.28])B(g,.05,h+.012,d+.012,'#5b3822',w*s,0,0,.6);B(g,w*.3,.03,.04,'#3a2416',0,h+.02,0,.5);for(const s of[-.13,.13])B(g,.025,.035,.035,'#3a2416',w*s,h,0,.5);for(const s of[-.14,.14])B(g,.05,.05,.012,'#d9b25a',w*s,h*.62,d/2,.3);return g};
const KUSY={
 kufry(g){for(let i=0;i<4;i++)B(g,1.3,.05,.46,'#8a5f3c',0,.06+i*.58,0);for(const x of[-.64,.64])B(g,.06,1.95,.48,'#6b452a',x,0,0);const b=['#a0522d','#2f5f6b','#8e2f2a','#c49a4a','#4f7046','#3b4a63'];kufr(g,-.3,.11,0,.52,.36,.24,b[0]);kufr(g,.3,.11,0,.5,.42,.22,b[1]);kufr(g,-.32,.69,0,.46,.3,.24,b[2]);kufr(g,.08,.69,0,.24,.42,.22,b[3]);kufr(g,.4,.69,0,.32,.36,.24,b[4]);kufr(g,-.2,1.27,0,.66,.34,.26,b[5]);kufr(g,.42,1.27,0,.3,.28,.22,b[0]);kufr(g,0,1.85,0,.6,.0+.2,.3,b[3],.12)},
 dvere(g){const r=add(g,new T.TorusGeometry(.82,.11,14,44),mat('#8a7a5c',.95),0,.86,-.12);const d=add(g,new T.CylinderGeometry(.76,.76,.09,44),mat('#35618c',.55),0,.86,-.1);d.rotation.x=Math.PI/2;for(let i=-3;i<4;i++){const h=Math.sqrt(.74*.74-(i*.2)**2)*2;B(g,.012,h,.012,'#264765',i*.2,.86-h/2,-.05)}O(g,.06,'#e0b13e',0,.86,.0,.25);for(let i=0;i<9;i++){const a=.5+i*.27;add(g,new T.SphereGeometry(.12,10,8),mat(i%2?'#549a55':'#3f7d43'),Math.cos(a)*.95,.86+Math.sin(a)*.95,-.05).scale.set(1,.8,.5)}for(const x of[-.55,.55]){V(g,.12,.09,.18,'#b9603c',x,0,.2);for(let i=0;i<4;i++)O(g,.05,['#f4d03f','#d86aa0','#fff','#c9483c'][i],x+Math.cos(i*1.6)*.06,.24,.2+Math.sin(i*1.6)*.06)}},
 stendr(g){for(const x of[-.6,.6]){V(g,.022,.022,1.6,'#aeb6bd',x,0,0,.3);B(g,.05,.04,.5,'#4a4f55',x,0,0,.4)}lez(add(g,new T.CylinderGeometry(.02,.02,1.24,12),mat('#aeb6bd',.3),0,1.58,0));['#2f6da8','#c9483c','#e0a92e','#3e9a63','#22272c','#f4f1ea','#d86aa0'].forEach((c,i)=>{const x=-.48+i*.16,t=G(g,x,1.52,0,Math.PI/2+.12*Math.sin(i*3));B(t,.42,.55,.045,c,0,-.62,0,.95);for(const s of[-1,1]){const r=B(t,.2,.17,.045,c,s*.24,-.27,0,.95);r.rotation.z=s*-.5}V(t,.008,.008,.09,'#cfd5da',0,-.06,0,.3)})},
 lekarna(g){B(g,1.05,1.7,.42,'#f7fafb',0,0,0,.35);for(const x of[-.25,.25])add(g,new T.PlaneGeometry(.44,.9),sklo('#cfe6ee'),x,1.12,.213,false);B(g,.02,1.6,.02,'#b7c4c4',0,.05,.215);for(let k=0;k<2;k++)for(let i=0;i<6;i++)V(g,.045,.045,.15,['#c9483c','#fff','#3e9a63','#e0a92e'][(i+k)%4],-.38+i*.15,.75+k*.42,.12,.4);B(g,.34,.1,.03,'#1f9463',0,.32,.21);B(g,.1,.34,.03,'#1f9463',0,.2,.212);B(g,.36,.24,.2,'#c9382e',0,1.7,0,.5);B(g,.16,.05,.02,'#fff',0,1.8,.1);B(g,.05,.16,.02,'#fff',0,1.745,.101)},
 stan(g){const s=new T.Shape();s.moveTo(-.68,0);s.lineTo(0,1.35);s.lineTo(.68,0);s.closePath();add(g,new T.ExtrudeGeometry(s,{depth:.75,bevelEnabled:false}),mat('#d9722b',.95),0,0,-.4);const v=new T.Shape();v.moveTo(-.26,0);v.lineTo(0,.95);v.lineTo(.26,0);add(g,new T.ShapeGeometry(v),mat('#4a2a18'),0,.01,.36,false);V(g,.05,.06,.14,'#30373e',.5,0,.45);V(g,.045,.045,.1,svit('#ffd76a',.8),.5,.14,.45);V(g,.055,.05,.03,'#30373e',.5,.24,.45)},
 repro(g){for(const x of[-.42,.42]){B(g,.42,1.15,.36,'#22272c',x,0,0,.7);for(const[y,r]of[[.36,.15],[.78,.1],[1.0,.045]]){const k=add(g,new T.CylinderGeometry(r,r*.8,.04,24),mat('#4a525a',.5),x,y,.185);k.rotation.x=Math.PI/2;add(g,new T.SphereGeometry(r*.35,12,8),mat('#14181c',.4),x,y,.2)}V(g,.018,.018,.55,'#4a4f55',x,1.15,0,.3);const s=G(g,x,1.72,.02);s.rotation.x=.5;s.rotation.y=x>0?-.4:.4;const b=add(s,new T.CylinderGeometry(.1,.08,.18,18),mat('#22272c',.4));b.rotation.x=Math.PI/2;const o_=add(s,new T.CircleGeometry(.085,20),svit(x>0?'#ff8a5a':'#5ab4ff',1),0,0,.092,false)}},
 dum(g){V(g,.5,.55,.55,'#7d5a3a',0,0,0);B(g,1.05,.06,.8,'#79a83e',0,.55,0,.95);B(g,.62,.42,.46,'#f3ead8',-.05,.61,0);const s=new T.Shape();s.moveTo(-.4,0);s.lineTo(0,.32);s.lineTo(.4,0);s.closePath();add(g,new T.ExtrudeGeometry(s,{depth:.56,bevelEnabled:false}),mat('#b5402f',.8),-.05,1.03,-.28);B(g,.09,.22,.09,'#a5523c',.13,1.16,-.05);B(g,.12,.23,.02,'#6b452a',-.05,.61,.235);for(const x of[-.25,.15])B(g,.12,.12,.02,svit('#ffe6a0',.35),x,.78,.235);for(const[x,z]of[[.4,.2],[.4,-.15],[-.44,.25]]){V(g,.015,.015,.08,'#6a4a30',x,.61,z);O(g,.075,'#3f7d43',x,.74,z)}B(g,.2,.14,.02,'#c9382e',.36,.68,.34);V(g,.01,.01,.12,'#e9edf0',.36,.6,.34)},
 'skrin-server'(g){for(const x of[-.3,.32]){B(g,.56,1.85,.6,'#23292f',x,0,0,.4);for(let k=0;k<8;k++){B(g,.48,.16,.03,k%3===2?'#39424b':'#46515c',x,.1+k*.21,.3,.35);for(let q=0;q<3;q++){const l=add(g,new T.SphereGeometry(.014,8,6),new T.MeshBasicMaterial({color:['#46e08a','#5ab4ff','#ffc04a'][(k+q)%3]}),x-.18+q*.05,.18+k*.21,.32,false);diody.push([l,rnd()*9])}}}},
 strom(g){V(g,.32,.24,.42,'#b9603c',0,0,0);V(g,.29,.29,.03,'#3b2a1e',0,.4,0);V(g,.05,.08,.75,'#6a4a30',0,.4,0);for(const[x,y,z,r]of[[0,1.45,0,.4],[-.24,1.25,.1,.28],[.26,1.28,-.05,.3],[.05,1.75,.05,.26]])add(g,new T.IcosahedronGeometry(r,1),mat(y>1.4?'#549a55':'#3f7d43',.85),x,y,z);for(let i=0;i<5;i++)O(g,.045,'#c9382e',Math.cos(i*1.3)*.33,1.25+(i%3)*.17,.2+Math.sin(i*2)*.1,.4)},
 flipchart(g){for(const s of[-.34,.34]){const l=V(g,.018,.022,1.75,'#8b939b',s,0,.05,.3);l.rotation.z=-s*.16}const z=V(g,.018,.022,1.65,'#8b939b',0,0,-.26,.3);z.rotation.x=.17;B(g,.86,.05,.1,'#4a4f55',0,.62,.12,.4);const p=G(g,0,1.2,.1);p.rotation.x=-.08;B(p,.86,1.12,.03,'#e9edf0',0,-.56,0,.4);add(p,new T.PlaneGeometry(.78,1.0),tm(tex(256,328,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.strokeStyle='#2f6fc9';c.lineWidth=7;c.beginPath();c.arc(128,96,52,0,7);c.stroke();c.strokeStyle='#c9483c';for(const[x,y]of[[48,210],[128,232],[208,210]]){c.beginPath();c.moveTo(128,148);c.lineTo(x,y-20);c.stroke();c.strokeRect(x-26,y-18,52,36)}c.fillStyle='#3e9a63';c.fillRect(40,276,176,9);c.fillRect(40,296,120,9)}),.9),0,-.02,.018,false)},
 hodiny(g){B(g,.62,.2,.42,'#5b3822',0,0,0,.5);B(g,.48,1.15,.32,'#7a4a2c',0,.2,0,.5);add(g,new T.PlaneGeometry(.3,.85),sklo('#cfe0ea'),0,.8,.165,false);B(g,.62,.56,.42,'#7a4a2c',0,1.3,0,.5);const s=new T.Shape();s.moveTo(-.36,0);s.quadraticCurveTo(0,.3,.36,0);s.closePath();add(g,new T.ExtrudeGeometry(s,{depth:.44,bevelEnabled:false}),mat('#5b3822',.5),0,1.86,-.22);add(g,new T.CircleGeometry(.21,36),tm(tex(128,128,(c)=>{c.fillStyle='#fdf8ea';c.fillRect(0,0,128,128);c.strokeStyle='#22272c';c.lineWidth=4;for(let i=0;i<12;i++){const a=i*.5236;c.beginPath();c.moveTo(64+Math.cos(a)*50,64+Math.sin(a)*50);c.lineTo(64+Math.cos(a)*58,64+Math.sin(a)*58);c.stroke()}c.lineWidth=6;c.beginPath();c.moveTo(64,64);c.lineTo(64,28);c.moveTo(64,64);c.lineTo(88,74);c.stroke()}),.6),0,1.58,.215,false);V(g,.012,.012,.6,'#d9a441',0,.55,.1,.3);const k=add(g,new T.CylinderGeometry(.09,.09,.03,24),mat('#d9a441',.25),0,.52,.1);k.rotation.x=Math.PI/2},
 kavovar(g){B(g,1.15,.9,.5,'#6b452a',0,0,0);B(g,1.22,.06,.58,'#e8e0d2',0,.9,0,.4);B(g,.66,.5,.4,'#b8322b',-.15,.96,0,.3);B(g,.7,.06,.44,'#cfd6dc',-.15,1.44,0,.25);for(const x of[-.32,.02]){V(g,.035,.035,.09,'#cfd6dc',x,1.1,.22,.25);const r=B(g,.04,.03,.2,'#22272c',x,1.12,.3)}for(let i=0;i<4;i++)V(g,.05,.04,.08,'#fff',-.38+i*.15,1.5,0,.4);for(const x of[-.32,.02])V(g,.05,.04,.08,'#fff',x,.97,.24,.4);V(g,.11,.08,.2,'#30373e',.42,.96,.05,.4);V(g,.12,.09,.18,sklo('#d9c9a8'),.42,1.16,.05)},
 knihovna(g){policeP(G(g,-.02,0,-.05),1,'#6b452a');for(const x of[.38,.68]){const l=B(g,.045,2.0,.05,'#c49a68',x,0,.32);l.rotation.x=-.13}for(let i=0;i<6;i++)B(g,.3,.035,.05,'#c49a68',.53,.25+i*.3,.29-i*.04)},
 recepce(g){B(g,2.1,.95,.42,'#7a4a2c',0,0,0,.5);for(let i=0;i<6;i++)B(g,.28,.68,.02,'#8f5a38',-.85+i*.34,.13,.215,.5);B(g,2.2,.07,.54,'#e8dcc8',0,.95,0,.25);V(g,.09,.1,.02,'#30373e',.25,1.02,.08,.4);add(g,new T.SphereGeometry(.08,22,10,0,6.283,0,1.57),mat('#f0c23e',.2),.25,1.04,.08);O(g,.016,'#f0c23e',.25,1.13,.08,.2);B(g,.4,.03,.28,'#8e2f2a',-.5,1.02,.05);B(g,.36,.012,.25,'#fdfaf0',-.5,1.05,.05);V(g,.05,.04,.16,'#9fc7d8',.8,1.02,0,.2);for(let i=0;i<5;i++)O(g,.045,['#d86aa0','#fff','#e0a92e'][i%3],.8+Math.cos(i*1.3)*.07,1.26,Math.sin(i*1.3)*.07)},
 testy(g){B(g,2.0,.06,.5,'#d6ab74',0,.7,0,.5);nohy4(g,1.85,.38,.7,'#4f7d6a');for(let i=0;i<4;i++){const l=G(g,-.72+i*.48,.768,.02,(rnd()-.5)*.25);add(l,new T.PlaneGeometry(.32,.42),tm(tex(128,168,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#8a99a8';for(let k=0;k<5;k++)c.fillRect(34,24+k*25,70,6);c.font='bold 26px system-ui';for(let k=0;k<5;k++){const o_=(k+i)%4;c.fillStyle=o_?'#1f9d63':'#cf3f36';c.fillText(o_?'✓':'✕',6,36+k*25)}c.strokeStyle='#cf3f36';c.lineWidth=5;c.beginPath();c.arc(100,146,14,0,7);c.stroke()}),.9),0,0,0,false).rotation.x=-Math.PI/2}for(const[x,c]of[[-.45,'#c9382e'],[.52,'#2f6fc9']]){const t=lez(V(g,.012,.012,.2,c,x,0,.2,.4));t.position.y=.775}},
 mapa(g){B(g,2.05,.08,.55,'#7a5233',0,.62,0,.5);nohy4(g,1.85,.42,.62,'#5b3822');const m=add(g,new T.PlaneGeometry(1.9,.5),tm(tex(608,160,(c,w,h)=>{c.fillStyle='#dfe6c4';c.fillRect(0,0,w,h);c.fillStyle='#9fc48a';for(let i=0;i<16;i++){c.beginPath();c.ellipse(rnd()*w,rnd()*h,40+rnd()*30,18+rnd()*14,rnd()*3,0,7);c.fill()}c.strokeStyle='#4f92c4';c.lineWidth=8;c.beginPath();c.moveTo(0,40);c.bezierCurveTo(160,20,240,150,w,100);c.stroke();c.strokeStyle='#d9772e';c.lineWidth=4;c.setLineDash([12,8]);c.beginPath();c.moveTo(40,h);c.bezierCurveTo(200,60,380,130,560,10);c.stroke()}),.9),0,.705,0,false);m.rotation.x=-Math.PI/2;for(const[x,z,c]of[[-.65,.08,'#cf3f36'],[-.1,-.1,'#2f6fc9'],[.35,.1,'#e0a92e'],[.75,-.06,'#1f9d63']]){add(g,new T.ConeGeometry(.045,.13,14),mat(c,.4),x,.77,z).rotation.x=Math.PI;O(g,.055,c,x,.87,z,.35)}},
 kostky(g){const c=['#2f7fd1','#e0a92e','#c9483c','#3e9a63','#8a62ad'];const k=(x,y,z,w,i)=>{B(g,w,.24,.26,c[i%5],x,y,z,.35);for(let q=0;q<Math.round(w/.13);q++)for(const s of[-.065,.065])V(g,.035,.035,.04,c[i%5],x-w/2+.065+q*.13,y+.24,z+s,.35)};k(-.75,0,0,.52,0);k(-.2,0,0,.52,1);k(.35,0,0,.52,2);k(.85,0,0,.39,3);k(-.5,.24,0,.52,4);k(.1,.24,0,.52,3);k(.62,.24,0,.39,0);k(-.2,.48,0,.52,2);k(.34,.48,0,.39,1);k(.05,.72,0,.39,0);k(.95,0,.42,.26,4);k(-.95,0,.4,.26,2)},
 karty(g){B(g,2.0,.62,.44,'#4b3a5c',0,0,0,.5);add(g,new T.BoxGeometry(1.94,.36,.4),new T.MeshStandardMaterial({color:'#dbeaf2',roughness:.1,transparent:true,opacity:.18,depthWrite:false}),0,.8,0,false);B(g,2.0,.04,.44,'#4b3a5c',0,.98,0,.5);['#1f9463','#d9a441','#2f6da8','#c9483c','#8a62ad','#1f9463','#d9772e'].forEach((c,i)=>{const k=G(g,-.78+i*.26,.66,.02);k.rotation.x=-.25;B(k,.19,.27,.012,'#fff',0,0,0);B(k,.17,.1,.014,c,0,.15,0);B(k,.12,.02,.014,'#8a99a8',0,.08,0);B(k,.12,.02,.014,'#8a99a8',0,.04,0)})},
 balici(g){B(g,2.05,.07,.55,'#c49a68',0,.72,0);nohy4(g,1.9,.42,.72,'#4a4f55');bedna(g,-.65,.79,0,.42,.3,.34,.1);bedna(g,-.12,.79,.02,.34,.22,.3,-.15);const r=add(g,new T.TorusGeometry(.09,.035,10,24),mat('#d9b25a',.4),.35,.88,.05);B(g,.06,.12,.05,'#c9382e',.35,.79,.12);lez(V(g,.09,.09,.45,'#d9c2a0',.78,0,-.05)).position.y=.88;bedna(g,-.5,.06,0,.6,.42,.4);bedna(g,.35,.06,0,.5,.34,.4,.1);},
 grafy(g){B(g,2.05,.5,.4,'#2c3645',0,0,0,.4);B(g,2.05,.05,.44,'#46546a',0,.5,0,.4);[.18,.3,.24,.42,.36,.55].forEach((h,i)=>B(g,.17,h,.17,svit(['#2f7fd1','#2f7fd1','#3e9a63','#3e9a63','#e0a92e','#e0a92e'][i],.12),-.85+i*.24,.55,0,.4));const k=add(g,new T.CylinderGeometry(.24,.24,.07,36,1,false,0,4.4),mat('#c9483c',.4),.8,.84,0);k.rotation.x=1.25;const l=add(g,new T.CylinderGeometry(.24,.24,.07,24,1,false,4.4,1.88),mat('#f0e4cc',.4),.83,.87,.02);l.rotation.x=1.25;V(g,.02,.02,.2,'#aeb6bd',.8,.55,-.03,.3)},
 schranky(g){for(const x of[-.8,.8])B(g,.07,1.05,.07,'#4a4f55',x,0,-.05);for(let k=0;k<2;k++)for(let i=0;i<5;i++){const x=-.8+i*.4,y=.3+k*.4;B(g,.36,.34,.3,['#2f6da8','#c9483c','#e0a92e','#3e9a63','#6d4a7c'][(i+k*2)%5],x,y,0,.4);B(g,.22,.025,.02,'#14181c',x,y+.24,.15);O(g,.018,'#e9edf0',x+.11,y+.1,.155,.3);if((i+k)%3===0){const o_=B(g,.2,.13,.012,'#fff',x,y+.2,.17);o_.rotation.x=.25}}},
 mixpult(g){B(g,2.05,.66,.5,'#30373e',0,0,0,.5);const p=G(g,0,.7,.02);p.rotation.x=.22;B(p,2.0,.05,.52,'#1b2127',0,0,0,.4);for(let i=0;i<16;i++){const x=-.9+i*.12;B(p,.012,.012,.24,'#4a525a',x,.05,.08);B(p,.05,.035,.04,['#e9edf0','#c9483c','#5ab4ff'][i%3],x,.055,.0+((i*7)%9)*.02,.3);V(p,.02,.02,.03,'#e0a92e',x,.05,-.16,.4)}for(const x of[-.55,.55]){B(g,.55,.34,.04,'#10161f',x,.9,-.2,.3);for(let i=0;i<9;i++)B(g,.035,.06+((i*5)%7)*.028,.01,svit(i>6?'#ff6a5a':'#46e08a',.8),x-.2+i*.05,.95,-.175)}},
 'police-krabic'(g){for(let i=0;i<3;i++)B(g,2.05,.05,.45,'#8b939b',0,.06+i*.5,0,.4);for(const x of[-1,0,1])for(const z of[-.2,.2])B(g,.045,1.1,.045,'#5b6b7a',x,0,z,.4);for(let k=0;k<2;k++)for(let i=0;i<4;i++){const x=-.76+i*.505;B(g,.42,.32,.36,['#c08f5c','#b5834f','#cba172'][(i+k)%3],x,.11+k*.5,0,.95);B(g,.2,.12,.012,'#fff',x,.2+k*.5,.182);B(g,.14,.03,.014,['#c9483c','#2f7fd1','#3e9a63'][(i+k)%3],x,.27+k*.5,.184)}},
 jeviste(g){B(g,2.1,.22,.7,'#6b452a',0,0,.05);for(const s of[-1,1])for(let i=0;i<5;i++){V(g,.075,.085,.98,'#a3272f',s*(1.0-i*.11),.2,-.22+((i%2)*.05),.95)}B(g,2.15,.14,.2,'#8e2029',0,1.06,-.2,.9);V(g,.09,.11,.02,'#30373e',0,.22,.1,.4);V(g,.012,.012,.62,'#aeb6bd',0,.24,.1,.3);const m=add(g,new T.SphereGeometry(.05,16,12),mat('#30373e',.3),0,.9,.1);for(const x of[-.75,.75])add(g,new T.SphereGeometry(.04,10,8),svit('#ffe6a0',1),x,.26,.36,false)},
 zavazadla(g){kufr(g,0,0,0,.66,.3,.42,'#8e2f2a',.1);kufr(g,.02,.32,0,.54,.24,.36,'#2f5f6b',-.12);kufr(g,-.02,.58,0,.42,.2,.28,'#c49a4a',.2)},
 mince(g){[[-.18,0,9],[.1,-.08,14],[.02,.2,5],[.28,.14,8]].forEach(([x,z,n])=>{for(let i=0;i<n;i++){const m=V(g,.1,.1,.032,i%2?'#f0c23e':'#e0ae2c',x+(rnd()-.5)*.014,i*.036,z+(rnd()-.5)*.014,.25)}});V(g,.32,.38,.02,'#5b3822',.03,-.005,.04)},
 zamek(g){B(g,.52,.46,.22,'#d9a441',0,.02,0,.3);const o_=add(g,new T.TorusGeometry(.17,.045,12,28,Math.PI),mat('#aeb6bd',.25),0,.62,0);for(const x of[-.17,.17])V(g,.045,.045,.16,'#aeb6bd',x,.47,0,.25);add(g,new T.CylinderGeometry(.05,.05,.02,18),mat('#30373e'),0,.29,.115).rotation.x=Math.PI/2;B(g,.035,.12,.02,'#30373e',0,.15,.112);const k=G(g,.36,.03,.16,.6);add(k,new T.TorusGeometry(.07,.02,8,20),mat('#cfd6dc',.25),0,0,0).rotation.x=Math.PI/2;B(k,.03,.025,.26,'#cfd6dc',0,-.012,.19,.25);B(k,.08,.025,.03,'#cfd6dc',.04,-.012,.29,.25)},
 obalka(g){V(g,.2,.24,.3,'#6b452a',0,0,0);const e=G(g,0,.36,0);e.rotation.x=-.12;B(e,.74,.48,.05,'#fffdf4',0,0,0);const t=new T.Shape();t.moveTo(-.37,.24);t.lineTo(0,-.04);t.lineTo(.37,.24);add(e,new T.ShapeGeometry(t),mat('#d9cfb0',.9,{side:2}),0,.24,.028,false);add(e,new T.CylinderGeometry(.06,.06,.02,20),mat('#b3322b',.4),0,.2,.035).rotation.x=Math.PI/2;B(e,.12,.1,.012,'#2f6da8',.27,.35,-.03)},
 lupa(g){V(g,.2,.24,.08,'#30373e',0,0,0,.4);V(g,.025,.025,.42,'#8b939b',0,.08,0,.3);const l=G(g,0,.72,0,.2);add(l,new T.TorusGeometry(.25,.035,12,36),mat('#d9a441',.25));const s=add(l,new T.CylinderGeometry(.23,.23,.02,32),sklo('#bfe3f2'));s.rotation.x=Math.PI/2;const r=B(l,.07,.3,.07,'#6b452a',.27,-.5,0,.5);r.rotation.z=.75;r.position.set(.27,-.27,0)},
 medaile(g){B(g,.3,.52,.32,'#d9a441',0,0,0,.4);B(g,.28,.36,.32,'#aeb6bd',-.29,0,0,.4);B(g,.28,.24,.32,'#b5764a',.29,0,0,.4);for(const[x,y,k]of[[0,.52,'#f0c23e'],[-.29,.36,'#dfe5ea'],[.29,.24,'#c98a52']]){V(g,.045,.05,.03,'#30373e',x,y,0);V(g,.012,.02,.07,k,x,y+.03,0,.25);V(g,.09,.04,.14,k,x,y+.1,0,.25)}},
 ctecka(g){V(g,.2,.24,.05,'#30373e',0,0,0,.4);V(g,.03,.03,.68,'#8b939b',0,.05,0,.3);const p=G(g,0,.78,.02);p.rotation.x=-.5;B(p,.42,.34,.05,'#22272c',0,-.17,0,.35);add(p,new T.PlaneGeometry(.26,.26),tm(tex(84,84,(c)=>{c.fillStyle='#fff';c.fillRect(0,0,84,84);c.fillStyle='#14181c';for(let y=0;y<10;y++)for(let x=0;x<10;x++)if((x*7+y*5+x*y)%3===0)c.fillRect(2+x*8,2+y*8,8,8);for(const[x,y]of[[2,2],[58,2],[2,58]]){c.fillStyle='#14181c';c.fillRect(x,y,24,24);c.fillStyle='#fff';c.fillRect(x+4,y+4,16,16);c.fillStyle='#14181c';c.fillRect(x+8,y+8,8,8)}}),.6),0,0,.03,false);B(p,.3,.012,.01,svit('#ff4a3a',1),0,0,.034)},
 mikrofon(g){V(g,.18,.21,.04,'#30373e',0,0,0,.4);V(g,.018,.018,.75,'#aeb6bd',0,.04,0,.25);const m=G(g,0,.86,.02);m.rotation.x=.45;V(m,.05,.035,.2,'#30373e',0,-.12,0,.35);O(m,.085,'#aeb6bd',0,.12,0,.35)},
 fotak(g){for(let i=0;i<3;i++){const l=V(g,.018,.022,.78,'#30373e',Math.sin(i*2.09)*.14,0,Math.cos(i*2.09)*.14,.4);l.rotation.set(-Math.cos(i*2.09)*.3,0,Math.sin(i*2.09)*.3)}const f=G(g,0,.78,0,.5);B(f,.36,.24,.16,'#22272c',0,0,0,.4);B(f,.14,.07,.1,'#22272c',0,.24,0,.4);const o_=add(f,new T.CylinderGeometry(.09,.1,.16,24),mat('#3a424a',.3),0,.12,.15);o_.rotation.x=Math.PI/2;add(f,new T.CircleGeometry(.07,24),mat('#6fa9d6',.1),0,.12,.232,false);O(f,.02,'#cf3f36',-.13,.255,0,.3)},
 kompas(g){V(g,.18,.26,.55,'#8a99a8',0,0,0);const k=G(g,0,.62,.02);k.rotation.x=.45;add(k,new T.CylinderGeometry(.3,.3,.07,36),mat('#d9a441',.25));add(k,new T.CylinderGeometry(.26,.26,.075,36),mat('#fdf8ea',.6));for(let i=0;i<4;i++){const s=G(k,0,.045,0,i*Math.PI/2);B(s,.02,.01,.06,'#30373e',0,0,.2)}for(const[s,c]of[[1,'#cf3f36'],[-1,'#e9edf0']]){const j=add(k,new T.ConeGeometry(.045,.2,4),mat(c,.3),.07*s,.055,-.09*s);j.rotation.set(-Math.PI/2*s,0,-.65);j.scale.z=.25}},
 vahy(g){V(g,.2,.24,.06,'#5b3822',0,0,0);V(g,.025,.035,.82,'#d9a441',0,.06,0,.25);const r=B(g,.72,.03,.03,'#d9a441',0,.86,0,.25);O(g,.045,'#d9a441',0,.92,0,.25);for(const s of[-.34,.34]){for(const d of[-.1,.1]){const n=V(g,.005,.005,.36,'#cfd6dc',s+d/2,.5,0,.3);n.rotation.z=d*2.6}const m=add(g,new T.SphereGeometry(.15,24,10,0,6.283,Math.PI/2,Math.PI/2),mat('#f0c23e',.25,{side:2}),s,.52,0);m.scale.y=.45}},
 batoh(g){B(g,.44,.52,.28,'#2f7d6b',0,.02,0,.9);B(g,.46,.16,.3,'#3f9a82',0,.5,0,.9);B(g,.3,.24,.1,'#276857',0,.08,.17,.9);B(g,.08,.05,.02,'#e0a92e',0,.24,.225,.5);lez(V(g,.1,.1,.54,'#d9772e',0,0,0,.95)).position.y=.74;for(const x of[-.16,.16])add(g,new T.TorusGeometry(.105,.016,6,20),mat('#30373e'),x,.74,0).rotation.y=Math.PI/2;V(g,.05,.05,.26,'#5ab4ff',.27,.08,.04,.3)},
 balik(g){bedna(g,0,0,0,.52,.38,.42,.15);bedna(g,.05,.38,0,.32,.22,.26,-.2);B(g,.16,.1,.012,'#fff',-.1,.16,.215)},
 knihy(g){['#a33b32','#2f5f8a','#d9a441','#3f7353','#6d4a7c','#d8d2c4'].forEach((c,i)=>{const k=G(g,(rnd()-.5)*.05,i*.085,0,(rnd()-.5)*.5);B(k,.42,.075,.3,c,0,0,0,.7);B(k,.4,.055,.02,'#fdfaf0',.0,.01,.145)});},
 mic(g){add(g,new T.SphereGeometry(.24,28,20),tm(tex(256,128,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#22272c';for(let y=0;y<3;y++)for(let x=0;x<6;x++){c.beginPath();for(let k=0;k<5;k++)c.lineTo(22+x*43+(y%2)*21+Math.cos(k*1.257)*11,22+y*42+Math.sin(k*1.257)*11);c.fill()}}),.5),0,.24,0);for(const[x,z]of[[.4,.1],[.55,-.2]]){add(g,new T.ConeGeometry(.09,.24,16),mat('#ee6a22',.6),x,.13,z);V(g,.13,.13,.015,'#d9541c',x,0,z)}},
 vysavac(g){V(g,.28,.28,.09,'#e9edf0',0,.02,0,.3);V(g,.24,.24,.015,'#30373e',0,.11,0,.3);V(g,.06,.06,.03,'#aeb6bd',0,.125,-.08,.3);add(g,new T.SphereGeometry(.018,10,8),svit('#46e08a',1),0,.13,.12,false);B(g,.3,.05,.03,'#30373e',0,.03,.27,.5);B(g,.24,.26,.12,'#30373e',.05,0,-.5,.4);add(g,new T.SphereGeometry(.014,8,6),svit('#5ab4ff',1),.05,.2,-.435,false)},
 kbelik(g){V(g,.19,.15,.32,'#e9edf0',0,0,0,.35);V(g,.175,.175,.02,'#2f7fd1',0,.305,0,.3);add(g,new T.TorusGeometry(.18,.01,6,24,Math.PI),mat('#8b939b',.3),0,.32,0).rotation.x=.6;for(const[a,h]of[[.4,.2],[1.5,.12],[2.4,.24]])B(g,.05,h,.02,'#2f7fd1',Math.cos(a)*.175,.3-h,Math.sin(a)*.175,.3);const v=G(g,.36,.06,.1,.6);lez(V(v,.055,.055,.26,'#e0a92e',0,0,0,.95)).position.y=0;const d=B(v,.025,.025,.3,'#8b939b',.17,-.01,.12,.3)},
 noviny(g){for(const x of[-.24,.24])B(g,.04,.75,.34,'#5b6b7a',x,0,0,.4);for(let i=0;i<3;i++){const p=G(g,0,.12+i*.22,.02-i*.06);p.rotation.x=-.35;B(p,.44,.02,.12,'#5b6b7a',0,0,0,.4);for(const x of[-.11,.11]){B(p,.19,.27,.015,['#fff','#ffe98a','#cfe6ff'][(i+(x>0?1:0))%3],x,.02,.02);B(p,.15,.05,.018,['#c9483c','#2f6da8','#3e9a63'][(i+(x>0?2:0))%3],x,.21,.021)}}}
};
const KUS=k=>{if(!k)return null;if(KUSY[k])return KUSY[k];const m=/^([a-z]+)-([abc])$/.exec(k);return m&&MOTIV[m[1]]?.[m[2].toUpperCase()]||null};
const PODLAHY={prkna:()=>tm(prkna(['#c0925f','#b58653','#cb9e6c'],10)),dlazba:()=>tm(dlazba('#e3e6e8','#c3cad0',11),.4),koberec:b=>tm(zrno(new T.Color(b).lerp(new T.Color('#9a9a9a'),.3).getStyle(),[b,'#8b8f94',new T.Color(b).lerp(new T.Color('#fff'),.5).getStyle()],9000,3)),beton:()=>tm(zrno('#a7abad',['#9a9ea1','#b4b8ba','#8f9497'],7000,3)),kamen:()=>tm(dlazba('#8b8478','#6b655b',7),.95)};
// obrázky projektů (logo, snímek webu) přijdou zvlášť v plocha-obrazky.js
const OBR={};let verzeObr=0,verzeObrH=0;
function nactiObrazky(v){
  if(!v||v===verzeObr)return;
  verzeObr=v;
  skript('plocha-obrazky.js',async()=>{
    const d=window.PLOCHA_OBRAZKY||{};
    for(const k in OBR)delete OBR[k];
    await Promise.all(Object.entries(d).flatMap(([id,o_])=>{
      OBR[id]={barva:/^#[0-9a-f]{6}$/.test(o_.barva||'')?o_.barva:''};
      return['logo','web'].filter(k=>/^data:image\/(svg\+xml|png|jpeg);base64,/.test(o_[k]||'')).map(k=>new Promise(r=>{
        const i=new Image();
        i.onload=()=>{
          OBR[id][k]=i;
          r()
        };
        i.onerror=r;
        i.src=o_[k]
      }))
    }));
    verzeObrH=v;
    if(D){
      obnovScenu();
      podpis=podpisD()
    }
  })
}
const NAHLED=new Map(),recept=d=>NAHLED.get(d.id)||d.vz||null;
function vzhledM(d){const m=MOTIV[d.motiv],r=recept(d),h=x=>typeof x==='function'?x(d):x,b=OBR[d.id]?.barva,tab=d.vzz==='claude'&&r?.tab||b||r?.tab||h(m.tab);
 return{tab,podl:r?.podlaha?()=>PODLAHY[r.podlaha](tab):()=>h(m.podl),ste:r?.stena||h(m.ste),kob:r?.koberec?(b&&d.vzz!=='claude'?[b,...r.koberec.slice(1,-1),b]:r.koberec):m.kob,stul:r?.stul||m.stul,A:KUS(r?.a)||m.A,B:KUS(r?.b)||m.B,C:KUS(r?.c)||m.C,D:KUS(r?.d),napis:r?.napis||''}}
const BARVY=['#4f6f8f','#7a5f86','#5d7f63','#a06a45','#8a4f55','#4c7f86'];
// co v místnosti stojí: [klíč, popis, splněno, čeho je potřeba]
const velke=x=>x?x[0].toUpperCase()+x.slice(1):'';
function vybaveni(d){const v=d.v||{prace:0},n=v.prace||0,co={PR:'sloučených PR',commity:'commitů'}[v.z]||'hotové práce';
 const zr=v.z==='PR'?`sloučené PR: ${v.pr}`:v.z==='commity'?`podle commitů: ${v.commitu}`:'';
 const zaklad=[['zacalo','Koberec, lampa a nástěnka','práce začala',v.zacalo,'začne práce'],['a',velke(d.kusy?.a)||'Hlavní kus podle motivu',n>=1?zr:'podle potvrzeného vzhledu',n>=1||!!d.vz?.a,'bude hotová první věc'],['police','Police, která se plní',zr,n>=3,`přibudou další hotové věci (${n} ze 3)`],['b',velke(d.kusy?.b)||'Další vybavení',zr,n>=10,`přibudou další hotové věci (${n} z 10)`],['c',velke(d.kusy?.c)||'Plná výbava',zr,n>=30,`přibudou další hotové věci (${n} z 30)`],
  ['dev','Okno s výhledem a rostliny',v.web?'běží dev':'projekt běží',v.dev,v.web?'poběží dev':'bude projekt v provozu']];
 return[...zaklad,['zivy','Cedule a světýlka',v.web?'živý web':'projekt je v provozu',v.zivy,v.web?'bude živý web':'bude projekt v provozu'],['vydani','Poháry za vydání',`vydání: ${v.vydani}`,v.vydani>0,'vyjde první verze']]}
const zaprasene=d=>(d.v?.dni||0)>=30&&!d.l.length;
const plnost=n=>Math.min(1,Math.log(1+n)/Math.log(101));
const podpisV=d=>d.v&&[JSON.stringify(recept(d)),d.vzz,!!d.lv&&d.lv.k,verzeObrH,d.motiv,vybaveni(d).map(x=>+!!x[3]).join(''),Math.round(plnost(d.v.prace)*16),Math.min(9,d.v.vydani),d.v.vydani>9?d.v.vydani:0,zaprasene(d)];
const roste_=[],mel=new Map();
function vybav(p,d){const v=d.v||{prace:0,vydani:0},je=Object.fromEntries(vybaveni(d).map(x=>[x[0],x[3]])),nah=NAHLED.has(d.id),m=vzhledM(d),pred_=mel.get(d.id);
 const kus=(k,x,y,z,ry,f)=>{if(!je[k])return;const g=G(p,x,y,z,ry);f(g);if(pred_&&!pred_.has(k)&&!klid){g.scale.setScalar(.01);roste_.push([g,performance.now()+400])}};
 if(nah)je.a=je.b=je.c=je.police=je.zacalo=true;je.d=je.police||!!d.vz?.d;
 mel.set(d.id,new Set(Object.keys(je).filter(k=>je[k])));
 const tab=m.tab,ob=OBR[d.id]||{};
  kostra(p,je.zacalo?m.podl():tm(zrno('#b3b0aa',['#a6a39d','#c0bdb7','#99968f'],9000,3)),je.zacalo?m.ste:'#e6e3dc');
  // jméno projektu: na začátku jen papír na zdi, pak tabule v barvě motivu
  const pis=(c,w,hh,b)=>{c.fillStyle=b;let q=74;c.font=`600 ${q}px system-ui`;while(c.measureText(d.n).width>w-60&&q>26){q-=3;c.font=`600 ${q}px system-ui`}c.textAlign='center';c.fillText(d.n,w/2,hh/2+q*.18);c.font='30px system-ui';c.globalAlpha=.85;c.fillText(d.org||'',w/2,hh-34)};
  // tabule: logo projektu, jméno a nápis z receptu; vedle visí snímek živého webu
  if(je.a){const web=ob.web,W=web?1.95:3.0,nap=m.napis||d.org||'';obraz(p,W,.95,(c,w,hh)=>{c.fillStyle=tab;c.fillRect(0,0,w,hh);let x0=0;if(ob.logo){const v=hh-64,i=ob.logo,k=Math.min((v-20)/i.height,(Math.min(v*1.9,w*.42)-20)/i.width),lw=i.width*k,lh=i.height*k,sir=Math.max(lw+24,v*.8);c.fillStyle='#fff';c.beginPath();c.roundRect(26,32,sir,v,14);c.fill();c.drawImage(i,26+(sir-lw)/2,32+(v-lh)/2,lw,lh);x0=26+sir}
    c.fillStyle='#fff';const st=x0+(w-x0)/2,sm=w-x0-44;let q=70;c.font=`600 ${q}px system-ui`;while(c.measureText(d.n).width>sm&&q>24){q-=2;c.font=`600 ${q}px system-ui`}c.textAlign='center';let l=[d.n];if(c.measureText(d.n).width>sm&&d.n.includes(' ')){const sl=d.n.split(' ');let r=0;while(r<sl.length-1&&c.measureText(sl.slice(0,r+1).join(' ')).width<sm*.95)r++;l=[sl.slice(0,Math.max(1,r)).join(' '),sl.slice(Math.max(1,r)).join(' ')]}l.forEach((x,i)=>c.fillText(zkrat(c,x,sm),st,hh/2+q*.18+(i-(l.length-1)/2)*q*1.1));let n=30;c.font=`${n}px system-ui`;while(c.measureText(nap).width>sm&&n>17)c.font=`${--n}px system-ui`;c.globalAlpha=.88;c.fillText(zkrat(c,nap,sm),st,hh-30)},web?-.73:-.2,1.75,-2.46,0,'#f3f0ea');
   if(web)obraz(p,1.05,.71,(c,w,hh)=>c.drawImage(web,0,0,web.width,web.width*hh/w,0,0,w,hh),.86,1.78,-2.46,0,'#30373e')}
  else{const g=obraz(p,1.9,.75,(c,w,hh)=>{c.fillStyle='#fbf7ea';c.fillRect(0,0,w,hh);pis(c,w,hh,'#39424b')},-.2,1.65,-2.46,0,null);g.rotation.z=-.03}
  if(!je.police){bedna(p,2.2,0,-1.9,.8,.55,.6,.15);if(v.prace<2)bedna(p,2.25,.55,-1.95,.55,.42,.45,-.25)}
  if(!je.a){bedna(p,-2.2,0,-1.8,.7,.5,.6,-.2);const z=G(p,-1.2,0,-2.15);for(const s of[-.2,.2])B(z,.05,1.5,.05,'#d9a441',s,0,0).rotation.x=-.16;for(let i=0;i<5;i++)B(z,.4,.04,.05,'#d9a441',0,.22+i*.27,.13-i*.045);V(p,.15,.12,.24,'#e9edf0',-.45,0,-2.0,.4);V(p,.13,.13,.012,'#5fa8d3',-.45,.235,-2.0)}
  kus('zacalo',0,0,0,0,g=>{if(m.kob)add(g,new T.CylinderGeometry(1.75,1.75,.03,48),tm(tex(512,512,c=>{[...m.kob,m.kob[0]].forEach((q,i)=>{c.fillStyle=q;c.beginPath();c.arc(256,256,256-i*40,0,7);c.fill()})}),1),.1,.012,.35,false);else{const b=BARVY[otisk(d.id)%6];B(g,3.7,.03,2.5,new T.Color(b).offsetHSL(0,0,-.08).getStyle(),.1,-.003,.35,1).castShadow=false;B(g,3.4,.03,2.2,new T.Color(b).offsetHSL(0,-.1,.16).getStyle(),.1,.003,.35,1).castShadow=false}
   const l=G(g,2.75,0,.55);V(l,.16,.18,.04,'#3b2a1e',0,0,0);V(l,.02,.02,1.45,'#3b2a1e',0,0,0);V(l,.14,.26,.3,svit('#ffe0a0',.55),0,1.4,0);
   const n=G(g,-2.95,1.55,-1.05,Math.PI/2);n.userData.st='x-';B(n,1.35,.95,.04,'#8a5f3c',0,-.47,0);B(n,1.25,.85,.05,'#c9a878',0,-.42,.005);for(let i=0;i<Math.min(9,1+v.prace);i++){const q=B(n,.26,.2,.012,['#fff','#ffe98a','#cfe6ff','#ffd2c2','#d8f0c8'][i%5],-.42+(i%3)*.42,.12-Math.floor(i/3)*.27,.036);q.rotation.z=(rnd()-.5)*.22;O(n,.014,'#c9483c',-.42+(i%3)*.42,.3-Math.floor(i/3)*.27,.05).castShadow=false}});
  kus('a',-2.2,0,-1.98,0,g=>m.A(g));kus('police',2.2,0,-2.2,0,g=>policeP(g,plnost(Math.max(v.prace,nah?20:0))));kus('b',-.05,0,-2.08,0,g=>m.B(g));kus('c',-2.5,0,-.55,.5,g=>m.C(g));
  if(m.D)kus('d',-2.5,0,1.95,.35,g=>m.D(g));kus('dev',0,0,0,0,g=>{okno(g,.95);if(!m.D)kytka(g,-2.6,2.1,1);kytka(g,2.7,-.45,.85)});
 kus('zivy',0,0,0,0,g=>{const s=G(g,0,0,-2.42);s.userData.st='z-';for(let i=0;i<19;i++){const x=-2.7+i*.3,q=add(s,new T.SphereGeometry(.032,10,8),svit(['#ffd76a','#ff9d7a','#9fe0ff'][i%3],1),x,2.64-Math.sin((i%6)/6*Math.PI)*.05,0,false);q.receiveShadow=false}
  const c=G(g,-2.95,2.32,.1,Math.PI/2);c.userData.st='x-';B(c,1.25,.34,.04,'#c99a2e',0,-.17,0,.3);add(c,new T.PlaneGeometry(1.17,.27),tm(tex(468,108,(k,w,h)=>{k.fillStyle='#f3cf6b';k.fillRect(0,0,w,h);k.fillStyle='#4a3408';k.textAlign='center';k.font='700 56px system-ui';k.fillText(v.web?'ŽIVÝ WEB':'V PROVOZU',w/2,74)}),.35),0,0,.023,false)});
 kus('vydani',0,0,0,0,g=>{const n=Math.min(9,v.vydani),s=G(g,-.2,0,-2.36);s.userData.st='z-';const w=3.3;
  B(s,w,.045,.24,'#6b452a',0,2.32,0);const k=v.vydani>=20?'#f0c23e':v.vydani>=5?'#cfd6dc':'#c98a52',kr_=(w-.7)/9;for(let i=0;i<n;i++){const q=G(s,-w/2+.18+i*kr_,2.365,0);B(q,.1,.04,.1,'#30373e',0,0,0);V(q,.012,.03,.07,k,0,.04,0,.25);V(q,.062,.03,.1,k,0,.1,0,.25);for(const e of[-1,1])add(q,new T.TorusGeometry(.026,.007,6,14),mat(k,.25),e*.065,.155,0)}
  add(s,new T.PlaneGeometry(.46,.17),tm(tex(184,68,(c,W_,h)=>{c.fillStyle='#30373e';c.fillRect(0,0,W_,h);c.fillStyle='#fff';c.textAlign='center';c.font='600 44px system-ui';c.fillText(v.vydani+'×',W_/2,50)}),.6),w/2-.27,2.46,.06,false)});
 if(zaprasene(d)){const g=G(p),r=new T.LineBasicMaterial({color:0xe8ebee,transparent:true,opacity:.75});for(const[x,z,ry,k]of[[-2.95,-2.45,0,'z-'],[2.95,-2.45,-Math.PI/2,'z-']]){const s=G(g,x,2.62,z,ry);s.userData.st=k;const b=[];for(let i=0;i<5;i++){const a=i/4*Math.PI/2;b.push(0,0,0,Math.cos(a)*.75,-Math.sin(a)*.12-.1,Math.sin(a)*.75)}for(const q of[.3,.55,.8])for(let i=0;i<4;i++)for(const j of[i,i+1]){const a=j/4*Math.PI/2;b.push(Math.cos(a)*.75*q,(-Math.sin(a)*.12-.1)*q,Math.sin(a)*.75*q)}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(b,3));s.add(new T.LineSegments(e,r))}
  const pr=add(g,new T.PlaneGeometry(5.9,4.9),tm(zrno('#cfcbc2',['#dedad2','#bdb9b0','#e8e5de'],6000,4),1,{transparent:true,opacity:.42,depthWrite:false}),0,.034,0,false);pr.rotation.x=-Math.PI/2}}
function policeP(g,k,b='#8a5f3c'){B(g,1.5,2,.06,b,0,0,-.16);for(const s of[-.74,.74])B(g,.05,2,.36,b,s,0,0);const ba=['#a33b32','#2f5f8a','#d9a441','#3f7353','#6d4a7c','#d8d2c4','#c46a3a'];let zb=Math.round(k*64);for(let i=4;i>=0;i--){B(g,1.46,.04,.36,b,0,i*.48,0);if(i<4){let x=-.68;while(x<.6&&zb-->0){const w=.05+rnd()*.05,h=.25+rnd()*.13;B(g,w,h,.22,ba[Math.floor(rnd()*7)],x+w/2,i*.48+.04,.02);x+=w+.006}}}}
function krokRustu(){for(let i=roste_.length;i--;){const[g,t]=roste_[i],k=Math.min(1,Math.max(0,(performance.now()-t)/800));g.scale.setScalar(Math.max(.01,k===1?1:1+2.7*(k-1)**3+1.7*(k-1)**2));if(k===1)roste_.splice(i,1)}}
function vyvojPa(d){if(!d?.v||d.id==='mimo')return'';const l=vybaveni(d),ma=l.filter(x=>x[3]),dalsi=l.find(x=>!x[3]);return`<h3>Vybavení místnosti</h3><ul>${ma.map(x=>`<li>${ues(x[1])}${x[2]?`<small>${ues(x[2])}</small>`:''}</li>`).join('')||'<li>Zatím jen stůl a krabice od stěhování.</li>'}</ul>${dalsi?`<p style="margin:6px 0 0;color:var(--s)">Příště přibude: ${ues(dalsi[1].toLowerCase())}, až ${ues(dalsi[4])}.</p>`:''}${zaprasene(d)?`<p style="margin:6px 0 0;color:var(--s)">Zaprášeno: poslední práce před ${d.v.dni} dny.</p>`:''}<h3>Vzhled</h3><div class="vzh">${d.lv?`<button data-lv="${ues(d.id)}">Návrh vylepšení</button>`:''}<a href="${ues(doClaudu(d))}">Upravit v Claude</a>${d.vz?`<button data-vr="${ues(d.id)}">Vrátit původní</button>`:''}</div>`}
// spojí nehybné kusy se stejným materiálem do jednoho objektu; pohyblivé, klikací a skrývané stěny nechá být
function sluc(k){const vyn=new Set([...[diody,karty,tyce,roste_].flatMap(l=>l.map(x=>x[0])),...plamen,...ag.map(q=>q.g)]),sk=new Map();k.updateMatrixWorld(true);
 (function jdi(x,r){for(const c of x.children){if(vyn.has(c)||c.userData.jas||c.userData.mistnost||c.userData.q)continue;const st=c.userData.st;if(c.isMesh){if(!st&&!Array.isArray(c.material)&&c.visible&&!c.children.length&&c.geometry.attributes.normal&&c.geometry.attributes.uv){const i=`${r.id}|${c.material.uuid}|${+c.castShadow}${+c.receiveShadow}`;sk.has(i)||sk.set(i,[r]);sk.get(i).push(c)}}else jdi(c,st?c:r)}})(k,k);
 const M=new T.Matrix4(),N=new T.Matrix3(),v=new T.Vector3();for(const[r,...l]of sk.values()){if(l.length<2)continue;const inv=r.matrixWorld.clone().invert();let n=0,ni=0;for(const m of l){n+=m.geometry.attributes.position.count;ni+=m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count}
  const po=new Float32Array(n*3),no=new Float32Array(n*3),uv=new Float32Array(n*2),ix=new Uint32Array(ni);let a=0,b=0;for(const m of l){const g=m.geometry,q=g.attributes,c=q.position.count;M.multiplyMatrices(inv,m.matrixWorld);N.getNormalMatrix(M);for(let i=0;i<c;i++){v.fromBufferAttribute(q.position,i).applyMatrix4(M).toArray(po,(a+i)*3);v.fromBufferAttribute(q.normal,i).applyMatrix3(N).normalize().toArray(no,(a+i)*3);uv[(a+i)*2]=q.uv.getX(i);uv[(a+i)*2+1]=q.uv.getY(i)}if(g.index)for(let i=0;i<g.index.count;i++)ix[b++]=g.index.getX(i)+a;else for(let i=0;i<c;i++)ix[b++]=a+i;a+=c;m.parent.remove(m);g.dispose()}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(po,3));g.setAttribute('normal',new T.BufferAttribute(no,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));const o_=new T.Mesh(g,l[0].material);o_.castShadow=l[0].castShadow;o_.receiveShadow=l[0].receiveShadow;r.add(o_)}}
// ---------- krabice PR ----------
const ZK={bez:'?',ok:'✓',bezi:'…',chyba:'✕',clovek:'!'};
const KB={bez:['#8a949e','bez kontrol'],ok:['#2c9a62','CI prošla'],bezi:['#3b82cf','CI běží'],chyba:['#cf3f36','CI spadla'],clovek:['#e39a1c','čeká na vás']};
function krabice(p,seznam,x,z){const g=G(p,x,0,z,-.12);g.userData.jas=1;for(let i=0;i<3;i++)B(g,1.25,.035,.3,'#b08a5e',0,.07,-.42+i*.42);for(const q of[-.5,.5])B(g,.09,.07,1.15,'#94714a',q,0,0);
 seznam.forEach((d,i)=>{const X=(i%2-.5)*.56,Y=.105+Math.floor(i/4)*.5,Z=(Math.floor(i%4/2)-.5)*-.54,b=KB[d.s][0],e=G(g,X,Y,Z,(rnd()-.5)*.2);const c=B(e,.5,.48,.48,b,0,0,0,.8);B(e,.09,.486,.486,new T.Color(b).offsetHSL(0,-.1,.2).getStyle(),0,0,0,.5);
  const stT=tm(tex(260,110,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle=b;c.fillRect(0,0,96,h);c.textAlign='center';c.fillStyle='#fff';c.font='bold 78px system-ui';c.fillText(ZK[d.s],48,d.s==='bezi'?66:83);c.fillStyle='#1d2329';c.font='bold 62px system-ui';c.fillText(d.c,178,78)}),.8);add(e,new T.PlaneGeometry(.45,.19),stT,0,.25,.247,false);add(e,new T.PlaneGeometry(.45,.19),stT,0,.25,-.247,false).rotation.y=Math.PI;
  const vr=add(e,new T.CircleGeometry(.185,30),new T.MeshBasicMaterial({map:tex(160,160,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle=new T.Color(b).offsetHSL(0,0,-.1).getStyle();c.textAlign='center';c.font='900 128px system-ui';c.fillText(ZK[d.s],80,d.s==='bezi'?100:126)}),toneMapped:false}),0,.489,0,false);vr.rotation.x=-Math.PI/2;
  c.userData.q={pr:d,e,g,zav:[e.children[0],e.children[1],vr],y0:Y,vrch:.105+Math.ceil(seznam.length/4)*.5,det:()=>`<b>PR ${ues(d.c)}</b><br>${ues(d.n)}<dl><dt>Stav</dt><dd>${KB[d.s][1]}</dd><dt>Otevřeno</dt><dd>${ues(d.d)}</dd></dl><p style="margin:8px 0 0;color:var(--s)">Kliknutím krabici rozbalíte.</p>`,o:c};cile.push(c)})}
const cile=[],steny=[];
// ---------- data ze sběru ----------
let D=null,DATA=[],PRS={},VY={},VZ=[],DENIKY=[],UK_=[],KLUB=[];
// kde v místnosti stojí stoly, další lidé, krabice PR a stolek s obálkami
const MI={st:[[-1.0,.15,.3],[1.35,.0,-.05]],dl:[[.2,-1.5,.2],[2.5,-1.3,-.4],[-2.45,1.3,.6]],pr:[1.75,1.85],vy:[-.4,1.85]};
// vzhled postavy: kdo ho má v nastavení, má svůj, ostatním se odvodí ze jména, aby byl pořád stejný
let VZHLED={};
const BARVY_POSTAVY=['triko','vlasy','kalhoty'],ZNAKY_POSTAVY=['zena','vousy','bryle','kratky','klobouk'];
const zNastaveni=v=>v&&Object.fromEntries([
 ...BARVY_POSTAVY.filter(k=>/^#([0-9a-f]{3}){1,2}$/i.test(v[k]||'')).map(k=>[k,v[k]]),
 ...ZNAKY_POSTAVY.filter(k=>k in v).map(k=>[k,!!v[k]])]);
const otisk=x=>{
  let h=2166136261;
  for(const c of x)h=Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0
};
function vzhled(q){
  const zn=zNastaveni(VZHLED[q.j.split(' ')[0]]);
  if(q.sez)return{triko:q.ai==='chatgpt'?'#2b3138':'#b8552f',vlasy:['#3a2a20','#6b4526','#2c2521','#a8602c'][otisk(q.id)%4],
    kalhoty:'#2d3742',bryle:otisk(q.id)%2};
  if(zn&&q.k)return zn;
  const h=otisk(q.k||q.id),b=(n,l)=>l[(h>>>n)%l.length];
  return{triko:b(0,['#4f7a52','#c65f6c','#2f6da8','#d08a2c','#7f3f4a','#5f8f94','#6d4a7c','#38618a','#3f8f7a','#b5642f']),
    vlasy:b(4,['#3a2a20','#6b4526','#2c2521','#a8602c','#b9b5ae','#c69a56','#5a3220']),
    zena:/(kyně|ačka|ířka|ařka|árka|elka|ečka|ovna|érka)\b/.test(q.r||'')?1:0,
    vousy:!(h>>>9&3)&&!/kyně|ka\b/.test(q.r||''),bryle:!(h>>>12&3),kratky:!(h>>>15&3)}
}
const SEDADLA=[{p:'odpociva',karty:1},
 {p:'odpociva',karty:1},
 {p:'odpociva',karty:1},
 {p:'odpociva',karty:1},
 {x:-5.82,z:1.38,ry:1.45,p:'odpociva',vys:.56,hrnek:'#fff'},
 {x:-5.85,z:.5,ry:1.35,p:'odpociva',vys:.56},
 {x:-2.83,z:.4,ry:-1.0,p:'odpociva',vys:.56,kniha:1},
 {x:4.0,z:-.12,ry:0,p:'fotbal'},
 {x:4.0,z:1.62,ry:Math.PI,p:'fotbal'},
 {x:5.3,z:-1.25,ry:.9,p:'chodi',hrnek:'#e0a92e'}];
for(let i=0;i<4;i++){
  const a=i*Math.PI/2+Math.PI/4;
  Object.assign(SEDADLA[i],{x:.15+Math.sin(a)*1.08,z:.75+Math.cos(a)*1.08,ry:a+Math.PI,vys:.52,kar:i})
}
// volná místa pro ty, kdo právě dokončili práci
const MISTA=[{x:6.3,z:-.6,ry:-1.0,p:'povida'},{x:1.6,z:-1.0,ry:-.9,p:'povida'},{x:-3.9,z:2.75,ry:2.6,p:'povida'},
  {x:-3.1,z:2.9,ry:-2.2,p:'povida'},{x:1.9,z:2.85,ry:1.4,p:'povida'},{x:2.75,z:2.95,ry:-1.5,p:'povida'},
  {x:6.2,z:.6,ry:-1.2,p:'povida'},{x:5.9,z:1.8,ry:-1.9,p:'povida'},{x:-1.7,z:2.7,ry:.4,p:'povida'},
  {x:2.2,z:-1.4,ry:.5,p:'povida'}];
// ---------- nástěnka ----------
const TY={predavka:'Předávka',zprava:'Zpráva'};
const HLASKY=[['karty','Kdo dává?'],['karty','Já čekám na esa…'],['odpociva','Dobrá káva.'],['fotbal','Góóól!'],
  ['fotbal','To byl aut!'],['karty','Přebíjím.'],['chodi','Dá si někdo kávu?'],['karty','Ještě jednu partii?'],
  ['povida','A testy prošly napoprvé.']];
const ST={pr:'pracuje',ce:'čeká na vás',vo:'odpočívá',st:'nejspíš stojí'},DX=7.3,DZ=9.0,ag=[],mi=[];
const cas=t=>{
  const h=t/3600|0,m=t%3600/60|0;
  return h?`${h} h ${String(m).padStart(2,'0')} min`:`${m} min ${String(t%60).padStart(2,'0')} s`
};
const SV=new T.Group();
S.add(SV);
let noveM=new Set(),rozm=[-14,14,-13,8];
let aktivni=[],zobrazene=[];
const MAX=10,pripnute=new Set();
const NEJ=()=>[...DATA].sort((a,b)=>b.vaha-a.vaha);
// do 3D jde nejvýš 10 projektů podle důležitosti; co už tam je, zůstává na místě, dokud nevypadne z první šestnáctky
function vyberMistnosti(){
  const p=NEJ().map(d=>d.id),chci=new Set([...pripnute].filter(i=>p.includes(i))),blizko=new Set(p.slice(0,14));
  for(const id of p.slice(0,6))chci.add(id);
  for(const id of zobrazene)if(blizko.has(id)&&chci.size<MAX)chci.add(id);
  for(const id of p)if(chci.size<MAX)chci.add(id);
  const zust=zobrazene.filter(i=>chci.has(i)),nove=p.filter(i=>chci.has(i)&&!zust.includes(i));
  zobrazene=[...zust,...nove]
}
const videt=()=>zobrazene;
function postavAgenta(p,a,mn){
  const g=clovek(p,a),b=document.createElement('button');
  b.className='j '+a.s;
  b.innerHTML=`<i class="b"></i>${ues(a.j)}${a.s==='vo'?'':`<em class="${ues(a.ai)}">${ues(NN[a.ai])}</em>`}<small></small>`;
  b.setAttribute('aria-label',`${a.j}, ${mn}, ${ST[a.s]}${a.s==='vo'?'':', běží v '+NN[a.ai]}`);
  o.append(b);
  const q=Object.assign(a,{mn,g,b,kl:a.k||a.id,w:0,vh:0,c:b.querySelector('small'),v:new T.Vector3(),o:g});
  g.userData.zas.userData.q=q;
  cile.push(g.userData.zas);
  ag.push(q);
  b.onpointerenter=b.onfocus=()=>ukaz(q);
  b.onclick=()=>karta(q.j);
  b.onpointerleave=b.onblur=()=>ukaz(null);
  b.onkeydown=e=>{
    if(e.key==='Escape')ukaz(null)
  }
}
const nazev=(t,x,z,klid_,ro,zh)=>{
  const e=document.createElement('button');
  e.className='m'+(klid_?' kl':'');
  e.textContent=t;
  if(klid_){
    const m=document.createElement('small');
    m.textContent=(zh?'jiný účet · ':'rozpracováno · ')+klid_;
    e.append(m)
  }
  if(ro){
    e.classList.add('ce');
    const m=document.createElement('small');
    m.textContent=`čeká na vás: ${ro}`;
    e.querySelector('small')?.remove();
    e.append(m)
  }
  e.setAttribute('aria-label','Přiblížit místnost '+t);
  if(t.length>26)e.firstChild.textContent=t.slice(0,25)+'…';
  e.onclick=()=>priblizit(t);
  o.append(e);
  mi.push([e,new T.Vector3(x,2.95,z),t])
};
const mis={};
let zam=null;
function mistnost(n,p,b,id){
  const m=add(p,new T.BoxGeometry(b[1]-b[0],2.7,b[3]-b[2]),new T.MeshBasicMaterial({visible:false}),(b[0]+b[1])/2,1.35,
    (b[2]+b[3])/2,false);
  m.receiveShadow=false;
  m.userData.mistnost=n;
  mis[n]={m,id,b:[p.position.x+b[0],p.position.x+b[1],p.position.z+b[2],p.position.z+b[3]]}
}
const zp=document.getElementById('zp'),pa=document.getElementById('pa');
pa.onclick=e=>{
  const lv=e.target.closest('[data-lv]');
  if(lv){
    lvUkaz(lv.dataset.lv,true);
    return
  }
  const vr=e.target.closest('[data-vr]');
  if(vr){
    const d=DATA.find(x=>x.id===vr.dataset.vr);
    if(d)volbaVz(d,'vratit');
    return
  }
  const b=e.target.closest('[data-pr]'),q=b&&najdiPR(b.dataset.pr);
  if(q)rozbal(q);
  const y=e.target.closest('[data-vy]'),z=y&&obl.find(q=>q.vy.k===y.dataset.vy);
  if(z)otevriVy(z);
  const a=e.target.closest('[data-ag]');
  if(a)karta(a.dataset.ag)
};
zp.onclick=()=>priblizit(null);
function priblizit(n){
  zabal();
  if(zam===n&&n)n=null;
  zam=n;
  ukaz(null);
  zp.style.display=pa.style.display=n?'block':'none';
  if(n)obsahPa(n);
  vypis();
  if(rucne)uhel();
  rucne=false;
  namir(true)
}
const vyPa=id=>{
  const l=(VY[id]||[]).filter(v=>!v.hotovo);
  return l.length?`<h3>Výstupy pro vás (${l.length})</h3><ul>${l.map(v=>`<li><button data-vy="${ues(v.k)}">${ues(v.n)}<small>${ues(v.soubor)}</small></button></li>`).join('')}</ul>`:''
};
const proc=d=>[d.l.length?'':null,PRS[d.id].length?`otevřené PR: ${PRS[d.id].length}`:null,
  (VY[d.id]||[]).some(v=>!v.hotovo)?'nové výstupy':null,UK_.some(u=>u.pid===d.id)?'něco čeká na vás':null].filter(Boolean).join(', ')||'nedávná práce';
function obsahPa(n){
  const id=mis[n].id,l=ag.filter(q=>q.mn===n),dd=DATA.find(q=>q.id===id),vic=dd?dd.l.length-l.length:0;
  pa.innerHTML=`<h2>${ues(n)}</h2>`+(id&&!l.length?`<p style="margin:4px 0 0"><b>Rozpracováno, teď tu nikdo nepracuje.</b><br>${{claude:'Zhasnuto: naposledy tu pracovalo sezení jiného účtu Claude.<br>',github:`Zhasnuto: patří účtu GitHubu ${ues(dd.gh)}, v komunikátoru máte zvolený jiný.<br>`}[zhasnuto(dd)]||''}Důvod: ${proc(dd)}.${dd.kdy?`<br>Naposledy ${ues(dd.kdy)}.`:''}</p>`:`<h3>Agenti (${l.length+vic}${id?'':` z ${KLUB.length}`})</h3><ul>${l.map(q=>`<li><button data-ag="${ues(q.j)}"><i class="b ${ues(q.s)}"></i>${ues(q.j)}${q.s==='vo'?'':` · ${NN[q.ai]}`}<small>${q.s==='vo'?(q.nap?'naposledy '+ues(q.nap):'běh nemám doložený'):ues(q.u)}</small></button></li>`).join('')}</ul>`)
 +vyPa(id||'klubovna')+(PRS[id]?.length?`<h3>Otevřené PR (${PRS[id].length})</h3><ul>${PRS[id].map(x=>`<li><button data-pr="${ues(x.repo)}#${ues(x.c)}"><i class="zn" style="background:${KB[x.s][0]}">${ZK[x.s]}</i>${ues(x.c)} ${ues(x.n)}<small>${KB[x.s][1]}, otevřeno ${ues(x.d)}</small></button></li>`).join('')}</ul>`:'')
 +vyvojPa(dd)
}
addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(lvId)lvZavri(true);else if(kniha)
   vratKnihu();
  else if(kh.classList.contains('o'))zasuvka(false);else if(kdoK)zavriKartu();else if($('sz').classList.contains('o'))
   seznam(false);
  else if(otev)zabal();else if(kw.classList.contains('o'))komunikator(false);else if(zam)priblizit(null)
});
// rozpracovaná místnost: zhasnuté zařízení, krabice PR zůstávají jasné
// místnost účtu, který teď není přihlášený (Claude) nebo zvolený v komunikátoru (GitHub): bez agenta se v ní zhasne úplně
const ghJiny=d=>!d.l.length&&!!d.gh&&!!UCT&&UCT!=='Ostatní'&&d.gh!==UCT,
  zhasnuto=d=>!d.l.length&&d.id!=='mimo'&&(d.jiny?'claude':ghJiny(d)?'github':'');
function ztlum(p,uplne){
  const km=new Map();
  (function jdi(x){
    if(x.userData.jas||x.userData.mistnost)return;
    if(x.isLight){
      x.visible=false;
      const i=plamen.indexOf(x);
      if(i>=0)plamen.splice(i,1)
    }
    if(x.isMesh){
      const i=plamen.indexOf(x);
      if(i>=0){
        plamen.splice(i,1);
        x.visible=false
      }else{
        let m=km.get(x.material);
        const f=y=>{
          const c=y.clone();
          c.color.multiply(uplne?new T.Color(.1,.12,.18):new T.Color(.34,.38,.46));
          if(uplne&&c.emissive)c.emissive.multiplyScalar(.03);
          return c
        };
        if(!m)km.set(x.material,m=Array.isArray(x.material)?x.material.map(f):f(x.material));
        x.material=m
      }
    }
    [...x.children].forEach(jdi)
  })(p)
}
function postav(){
  const bylo=zam;
  roste_.length=0;
  tv.length=0;
  obl.length=0;
  znaky.length=0;
  ramy.length=0;
  otev=null;
  balim.length=0;
  kr.classList.remove('o');
  zam=null;
  zp.style.display=pa.style.display='none';
  for(const k in mis)delete mis[k];
  if(akt)ukaz(null);
  const spol=new Set(Object.values(mc));
  SV.traverse(m=>{
    if(!m.isMesh)return;
    m.geometry.dispose();
    for(const x of[m.material].flat())if(!spol.has(x)){
      if(x.map&&x.map!==kod&&x.map!==paprT)x.map.dispose();
      x.dispose()
    }
  });
  SV.clear();
  for(const q of ag)q.b.remove();
  for(const m of mi)m[0].remove();
  for(const x of lvz)x[0].remove();
  lvz.length=0;
  for(const x of[ag,mi,cile,diody,karty,tyce,plamen])x.length=0;
  // klubovna stojí vždy vpředu vlevo; pracovní místnosti zaplní řadu za ní a místa vpravo
  const vi=videt(),n=vi.length,sl=n<=2?2:n<=3?3:4,misto=[];
  for(let i=0;i<sl;i++)misto.push([i,0]);
  for(let i=2;i<sl;i++)misto.push([i,1]);
  for(let k=1;misto.length<n;k++)for(let i=0;i<sl;i++)misto.push([i,-k]);
  const x0=-(sl-1)/2*DX,zmin=Math.min(0,...misto.slice(0,n).map(m=>m[1]));
  rozm=[x0-3.2,-x0+3.2,(zmin-.5)*DZ-2.6,.5*DZ+3.9];
  const kl=G(SV,x0+DX/2,0,.5*DZ);
  postavKlubovnu(kl);
  nazev('Klubovna',kl.position.x-7.1,kl.position.z-1.2);
  mistnost('Klubovna',kl,[-7.3,7.2,-2.7,3.8]);
  vi.forEach((id,i)=>{
    const pracuje=aktivni.includes(id),d=DATA.find(q=>q.id===id),[sx,sz]=misto[i],p=G(SV,x0+sx*DX,0,(sz-.5)*DZ);
    vybav(p,d);
    const sm=oznac(p,d);
    nazev(d.n,p.position.x-3.1,p.position.z-1,pracuje?'':d.kdy||'dříve',sm.ro,zhasnuto(d));
    lvZnacka(d,p.position.x+.35,p.position.z-2.4);
    if(lvz.length&&lvz.at(-1)[2]===d)lvz.at(-1)[0]._n=d.n;
    mistnost(d.n,p,[-3.2,3.1,-2.7,3.8],id);
    if(PRS[id].length)krabice(p,PRS[id].slice(0,8).map(x=>({...x,id,mn:d.n})),...MI.pr);
    const stoly=pracuje?MI.st.slice(0,Math.max(1,Math.min(MI.st.length,d.l.length))):MI.st.slice(0,1);
    stoly.forEach(([x,z,ry],i)=>{
      const g=G(p,x,0,z,ry);
      stul(g,vzhledM(d).stul,true,d.l[i]?.ai||'claude',!d.l[i]);
      zidle(g)
    });
    d.l.slice(0,MI.st.length+MI.dl.length).forEach((a,i)=>{
      const[x,z,ry]=MI.st[i]||MI.dl[i-MI.st.length];
      postavAgenta(p,{...a,...vzhled(a),x,z,ry,p:MI.st[i]?'pise':a.s==='ce'?'stoj':'povida'},d.n)
    });
    if(VY[id])obalkyVy(p,id);
    televize(p,d.n,2.5,2.7,1.15,d.l.map(a=>a.j),pracuje?'prace':'vyp');
    sluc(p);
    if(!pracuje)ztlum(p,zhasnuto(d));
    if(noveM.has(id)&&!klid){
      p.scale.setScalar(.01);
      p.userData.roste=performance.now()
    }
  });
  const klub=[...SEDADLA,...MISTA];
  KLUB.slice(0,klub.length).forEach((a,i)=>postavAgenta(kl,{...a,...vzhled(a),...klub[i],s:'vo',t:0,u:'',k:a.k,nap:a.naposledy},'Klubovna'));
  obalkyVy(kl,'klubovna');
  televize(kl,'Klubovna',3.7,3.4,1.2,[],'prehled');
  sluc(kl);
  if(KJ.podle!==null)krajina();
  steny.length=0;
  SV.updateMatrixWorld(true);
  SV.traverse(m=>{
    if(m.userData.st){
      const v=m.getWorldPosition(new T.Vector3());
      steny.push([m,m.userData.st,v.x,v.z])
    }
  });
  vypis();
  napis();
  if(bylo&&mis[bylo]){
    zam=bylo;
    zp.style.display=pa.style.display='block';
    obsahPa(bylo);
    vypis();
    rucne=true
  }
  velikost();
  nastavJmena();
  if(kdoK){
    if(ag.some(q=>q.j===kdoK))karta(kdoK);else zavriKartu()
  }
  if(kw.classList.contains('o'))komun()
}
const vz=document.getElementById('vz'),nb=document.getElementById('nb');
let fl='vse',nej=null;
const ue=(t,k,x)=>{
  const e=document.createElement(t);
  if(k)e.className=k;
  if(x!=null)e.textContent=x;
  return e
};
function vypis(){
  komun();
  const po=vz.scrollTop;
  vz.replaceChildren();
  const l=VZ.filter(v=>(fl==='vse'||v.typ===fl)&&(!zam||zam==='Klubovna'||v.pid===mis[zam]?.id));
  for(const v of l){
    const li=ue('li',nej?.has(v.klic)?'no':''),b=ue('button'),k=ue('div','kdo'),d=DATA.find(x=>x.id===v.pid);
    k.append(ue('span','',`${v.a} → ${v.b}`),ue('i','',v.cas));
    const st=ue('div','st');
    st.append(ue('b','',TY[v.typ]),`${d?' · '+d.n:''} · ${v.stav}`);
    b.append(k,ue('p','',v.x),st);
    b.onclick=()=>{
      if(d&&zam!==d.n)naMistnost(d.id)
    };
    li.append(b);
    vz.append(li)
  }
  if(!l.length){
    const li=ue('li','',D?'Za posledních 24 hodin tu žádný vzkaz není.':'Načítám…');
    li.style.cssText='padding:14px 16px;color:var(--s)';
    vz.append(li)
  }
  vz.scrollTop=po;
  nej=null
}
const obalky=[];
function posli(v){
  const na=(x)=>ag.find(q=>q.j===x||q.u===x&&q.sez||q.j.startsWith(x+' ')),a=na(v.a),b=na(v.b);
  if(klid||!(a||b))return;
  const m=G(S);
  B(m,.62,.4,.05,'#fffdf4',0,-.2,0);
  const t=new T.Shape();
  t.moveTo(-.3,.19);
  t.lineTo(0,-.04);
  t.lineTo(.3,.19);
  for(const z of[.031,-.031])add(m,new T.ShapeGeometry(t),mat('#d8cfb4',.9,{side:2}),0,0,z,false);
  O(m,.05,'#c0392b',0,-.03,.04);
  const kde=q=>q?q.g.getWorldPosition(new T.Vector3()).setY(1.7):new T.Vector3(rozm[0]-2,3,(rozm[2]+rozm[3])/2);
  obalky.push({m,a:kde(a),b:kde(b),t:performance.now()})
}
document.querySelectorAll('.fi button').forEach(b=>b.onclick=()=>{
  fl=b.dataset.f;
  document.querySelectorAll('.fi button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  vypis()
});
const sk=document.getElementById('sk');
sk.onclick=()=>{
  const z=nb.classList.toggle('zav');
  sk.textContent=z?'»':'«';
  sk.setAttribute('aria-expanded',!z);
  sk.setAttribute('aria-label',z?'Rozbalit nástěnku':'Sbalit nástěnku')
};

// ---------- televize na stěně ----------
const tv=[];
const znaky=[],ramy=[];
const stavM=id=>{
  const u=ukolyMe().filter(x=>x.id===id&&!ODL.has(x.key));
  return{ro:u.filter(x=>x.t==='Rozhodnout').length,pr:u.some(x=>x.t==='Zkontrolovat')}
};
function oznac(p,d){
  const v=stavM(d.id);
  if(!v.ro&&!v.pr||ghJiny(d))return{ro:0,pr:false};
  const c=v.ro?0xf59a0c:0xd8362c,g=G(p);
  g.userData.jas=1;
  const m=new T.MeshBasicMaterial({color:c,transparent:true,opacity:.95,toneMapped:false});
  for(const[w,l,x,z]of[[6.75,.16,0,-2.82],[6.75,.16,0,3.9],[.16,6.88,-3.35,.54],[.16,6.88,3.35,.54]])add(g,new T.BoxGeometry(w,.1,l),m,x,.0,z,false).receiveShadow=false;
  ramy.push(m);
  if(v.ro){
    const z=G(g,2.3,3.15,-2.55);
    z.scale.setScalar(1.2);
    const ma=new T.MeshStandardMaterial({color:0xf07c00,emissive:0xe06000,emissiveIntensity:.42,roughness:.4}),
      te=add(z,new T.CylinderGeometry(.42,.2,1.5,28),ma,0,1.45,0);
    O(z,.27,ma,0,.3,0);
    add(z,new T.SphereGeometry(.42,28,14,0,Math.PI*2,0,Math.PI/2),ma,0,2.2,0);
    te.castShadow=true;
    const zas=add(z,new T.CylinderGeometry(.6,.5,2.8,10),new T.MeshBasicMaterial({visible:false}),0,1.35,0,false);
    zas.userData.q={znak:d.n,o:zas,
      det:()=>`<b>${ues(d.n)} čeká na vás</b><br>${ukolyMe().filter(x=>x.id===d.id&&x.t==='Rozhodnout'&&!ODL.has(x.key)).map(x=>ues(x.n)).join('<br>')}`};
    cile.push(zas);
    znaky.push(z)
  }
  return v
}

function krokZnaku(t){
  for(const z of znaky){
    z.visible=!zam;
    z.position.y=3.15+(klid?0:Math.abs(Math.sin(t*2.1))*.28);
    if(!klid)z.rotation.y=t*.9
  }
  for(const m of ramy)m.opacity=klid?.95:.78+.2*Math.sin(t*3.2)
}
function televize(p,n,zed,W_,x,agenti,rezim){
  const w=W_,h=w*9/16,g=G(p,x,1.62,zed-.07,Math.PI);
  g.userData.st='z+';
  B(g,w+.12,h+.12,.07,'#14181c',0,-h/2-.06,0,.35);
  B(g,.5,.05,.12,'#2b3137',0,-h/2-.13,.03);
  const c=document.createElement('canvas');
  c.width=1120;
  c.height=630;
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=8;
  const m=add(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,toneMapped:false}),0,0,.04,false);
  m.receiveShadow=false;
  const dio=add(g,new T.SphereGeometry(.014,8,6),new T.MeshBasicMaterial({color:rezim==='vyp'?0xc0392b:0x46e08a}),w/2-.02,-h/2-.03,
    .04,false);
  dio.receiveShadow=false;
  const o_={n,g,c,t,agenti,rezim,od:performance.now()-4000-rnd()*4000,kdy:0};
  tv.push(o_);
  kresliTv(o_)
}
const BT={$:'#7cc7ff',ok:'#7fe0a0',ne:'#ff8f86','#':'#93a4b5'};
const zkrat=(k,x,w)=>{
  if(k.measureText(x).width<=w)return x;
  while(x&&k.measureText(x+'…').width>w)x=x.slice(0,-1);
  return x+'…'
};
function kresliTv(v){const k=v.c.getContext('2d'),W=v.c.width,H_=v.c.height;k.textAlign='left';k.fillStyle=v.rezim==='vyp'?'#0b0e11':'#101821';k.fillRect(0,0,W,H_);
 if(v.rezim==='vyp'){k.fillStyle='#46525e';k.textAlign='center';k.font='34px system-ui';k.fillText('Teď tu nikdo nepracuje',W/2,H_/2);v.t.needsUpdate=true;return}
 if(v.rezim==='prehled'){k.fillStyle='#e9eff5';k.font='600 46px system-ui';k.fillText('Kdo právě pracuje',40,72);const l=ag.filter(q=>q.s!=='vo');k.font='31px system-ui';if(!l.length){k.fillStyle='#93a4b5';k.fillText('Nikdo. Všichni jsou v klubovně.',40,140)}
  l.slice(0,9).forEach((q,i)=>{const y=134+i*53;k.fillStyle=({ce:'#e39a1c',st:'#e0574d'})[q.s]||'#2fb673';k.beginPath();k.arc(52,y-10,10,0,7);k.fill();k.fillStyle='#e9eff5';k.fillText(q.j,80,y);k.fillStyle='#93a4b5';k.fillText(zkrat(k,`${q.mn}: ${q.u}`,W-540),250,y);k.textAlign='right';k.fillText(cas(q.t),W-34,y);k.textAlign='left'});v.t.needsUpdate=true;return}
 const l=ag.filter(q=>v.agenti.includes(q.j)),sl=W/Math.max(1,l.length),t=(performance.now()-v.od)/1000;
 l.forEach((q,i)=>{const x=i*sl,w=sl-56;k.save();k.beginPath();k.rect(x,0,sl,H_);k.clip();k.fillStyle=q.s==='ce'?'#5b3f0b':q.s==='st'?'#5a1e1a':'#1b2733';k.fillRect(x,0,sl,104);if(i){k.fillStyle='#33414f';k.fillRect(x,0,3,H_)}
  k.fillStyle='#fff';k.font='600 36px system-ui';k.fillText(q.j,x+28,46);const sj=k.measureText(q.j).width;k.fillStyle=NB[q.ai]==='#22272c'?'#e9eff5':NB[q.ai];k.font='600 25px system-ui';k.fillText(NN[q.ai],x+44+sj,45);k.textAlign='right';k.fillStyle='#c5d1dc';k.font='26px system-ui';k.fillText(cas(q.t),x+sl-26,45);k.textAlign='left';k.fillStyle='#c5d1dc';k.fillText(zkrat(k,q.u,w),x+28,86);
  if(q.s==='ce'){k.textAlign='center';k.fillStyle='#ffc55c';k.font='600 58px system-ui';k.fillText('Čeká na vás',x+sl/2,H_/2+30);k.fillStyle='#c5d1dc';k.font='32px system-ui';k.fillText(zkrat(k,q.du||'',w),x+sl/2,H_/2+88);k.textAlign='left';k.restore();return}
  // řádky se postupně vypisují jako v terminálu
  const r_=(q.kroky||[]).map(([z,x])=>(z==='ok'?'ok ':z==='ne'?'ne ':'$ ')+x);if(!r_.length)r_.push('# zatím bez kroků');if(q.s==='st')r_.push('# '+q.du);const radky=r_.slice(),stari_=(performance.now()-(q.krokOd||0))/1000;if(stari_<2&&radky.length)radky[radky.length-1]=radky[radky.length-1].slice(0,Math.ceil(stari_/1.4*radky[radky.length-1].length));
  k.font=`${l.length>1?25:30}px ui-monospace,Menlo,monospace`;const vy=l.length>1?44:49,mx=Math.floor((H_-135)/vy);radky.slice(-mx).forEach((a,j,c_)=>{const z=a.startsWith('ok')?'ok':a.startsWith('ne ')?'ne':BT[a[0]]?a[0]:'',y=152+j*vy,tx=z==='ok'?'✓'+a.slice(2):z==='ne'?'✕'+a.slice(2):a;k.fillStyle=BT[z]||'#dbe4ec';const te=zkrat(k,tx,w);k.fillText(te,x+28,y);if(j===c_.length-1&&t%1<.55){k.fillStyle='#e9eff5';k.fillRect(x+34+k.measureText(te).width,y-vy*.5,13,vy*.62)}});k.restore()});v.t.needsUpdate=true}
function krokTv(){
  const n=performance.now();
  for(const v of tv)if(v.g.visible&&v.rezim!=='vyp'&&n-v.kdy>(v.rezim==='prehled'?1000:klid?1000:110)&&(!zam||zam===v.n)){
    v.kdy=n;
    if(klid)v.od=n-9e3;
    kresliTv(v)
  }
}
const kr=document.getElementById('kr');
let otev=null;
const balim=[];
const DAL={bez:()=>'PR nemá žádné automatické kontroly.',ok:d=>d.proc,bezi:()=>'Nic. Počká se, až CI doběhne.',
  chyba:()=>'Dokud se to neopraví, nic se neslučuje.',clovek:()=>'Rozhodnout musíte vy na GitHubu.'};
const odkaz=(u,t)=>{
  const a=ue('a','',t);
  if(!u||adresaOk(u))a.href=u;
  a.target='_blank';
  a.rel='noopener';
  return a
};
function plast(q){const b=KB[q.pr.s][0],g=G(q.e),t=.025,W_=.5,h=.46,sv=new T.Color(b).offsetHSL(0,-.05,-.1).getStyle();B(g,W_,t,W_,sv,0,0,0);for(const z of[-1,1]){B(g,W_,h,t,b,0,0,z*(W_/2-t/2));B(g,t,h,W_,b,z*(W_/2-t/2),0,0)}
 const kl=[];for(let i=0;i<4;i++){const p=G(g,0,h,0,i*Math.PI/2),n=G(p,0,0,W_/2-.012);B(n,W_-.02,.018,.25,b,0,0,-.125);kl.push(n)}
 const l=G(g,0,.1,0);for(let i=0;i<3;i++){const x=B(l,.3,.36,.012,['#fff','#f4efe0','#e9f1f8'][i],(i-1)*.05,0,(i-1)*.07);x.rotation.z=(i-1)*-.09}return{g,kl,l}}
function rozbal(q){
  if(otev===q){
    zabal();
    return
  }
  if(otev)zabal();
  ukaz(null);
  otev=q;
  q.pl??=plast(q);
  q.pl.g.visible=true;
  q.zav.forEach(m=>m.visible=false);
  if(!balim.includes(q))balim.push(q);
  q.cil=1;
  q.k??=0;
  const d=q.pr;
  kr.replaceChildren();
  const h=ue('header'),n=ue('b','',`PR ${d.c}: ${d.n}`),bt=ue('button','','Zabalit');
  h.style.background=new T.Color(KB[d.s][0]).offsetHSL(0,0,-.09).getStyle();
  n.append(ue('span','',`${KB[d.s][1]} · otevřeno ${d.d}`));
  h.append(n,bt);
  bt.onclick=zabal;
  const dl=ue('dl'),radek=(a,x)=>{
    const e=ue('dd');
    e.append(x);
    dl.append(ue('dt','',a),e)
  };
  radek('Kde',`${d.mn}, repozitář ${d.repo}`);
  radek('Kontroly',d.proc);
  radek('Co dál',d.soucast?`Sloučit PR ${d.soucast} a tenhle zavřít.`:DAL[d.s](d));
  if(d.ucet)radek('Účet',`${d.ucet}. Pod jiným účtem ukáže GitHub chybu 404.`);
  const pt_=ue('div','tl');
  pt_.append(odkaz(d.url,d.s==='clovek'?'Rozhodnout na GitHubu':'Otevřít na GitHubu'));
  kr.append(h,dl,pt_);
  kr.classList.remove('o');
  void kr.offsetWidth;
  kr.classList.add('o');
  umistiKr();
  bt.focus({preventScroll:true})
}
function zabal(){
  if(!otev)return;
  otev.cil=0;
  otev=null;
  kr.classList.remove('o')
}
const vkr=new T.Vector3();
function umistiKr(){
  if(!otev)return;
  otev.e.getWorldPosition(vkr).project(K);
  const w=o.clientWidth,h=o.clientHeight,x=(vkr.x+1)/2*w,y=(1-vkr.y)/2*h,vl=x+(otev.vy?110:60)+350>w;
  kr.style.setProperty('--ox',vl?'100%':'0');
  kr.style.transform=`translate(${Math.max(8,Math.min(vl?x-(otev.vy?450:410):x+(otev.vy?110:60),w-358))}px,${Math.max(8,Math.min(y-kr.offsetHeight*.55,h-kr.offsetHeight-8))}px)`
}
function krokKrabic(){
  for(let i=balim.length;i--;){
    const q=balim[i];
    q.k=klid?q.cil:q.k+(q.cil-q.k)*.13;
    if(Math.abs(q.cil-q.k)<.004)q.k=q.cil;
    const k=q.k;
    q.e.position.y=q.y0+(q.vrch+.25-q.y0)*k;
    q.e.scale.setScalar(1+k*.7);
    q.pl.kl.forEach(n=>n.rotation.x=k*2.25);
    q.pl.l.position.y=.04+k*.3;
    if(!q.cil&&q.k===0){
      q.pl.g.visible=false;
      q.zav.forEach(m=>m.visible=true);
      balim.splice(i,1)
    }
  }
  umistiKr()
}
const najdiPR=c=>cile.map(m=>m.userData.q).find(q=>q.pr&&q.pr.repo+'#'+q.pr.c===c);
// ---------- obálky s výstupy pro člověka ----------
const mv=id=>id==='klubovna'?'Klubovna':DATA.find(d=>d.id===id)?.n||'',obl=[];
function obalkyVy(p,id){const[x,z]=id==='klubovna'?[-5.45,2.75]:MI.vy,l=(VY[id]||[]).filter(v=>!v.hotovo).slice(0,3);if(!l.length)return;const g=G(p,x,0,z);g.userData.jas=1;V(g,.3,.3,.04,'#8a5f3c',0,.62,0,.5);V(g,.035,.05,.62,'#5b3822',0,0,0);V(g,.2,.22,.03,'#5b3822',0,0,0);
 l.forEach((v,i)=>{const e=G(g,(i-(l.length-1)/2)*.62,1.0+i*.08,0);e.rotation.set(-.2,.12-i*.24,0);const pap=new T.MeshStandardMaterial({color:v.videl?'#dfe3e6':'#fff3cf',roughness:.8,emissive:v.videl?0:0xffc24a,emissiveIntensity:v.videl?0:.22});const m=B(e,.56,.38,.03,pap,0,-.19,0);const t=new T.Shape();t.moveTo(-.27,.18);t.lineTo(0,-.04);t.lineTo(.27,.18);for(const q of[.018,-.018])add(e,new T.ShapeGeometry(t),mat(v.videl?'#c3c9cd':'#e3bf6a',.9,{side:2}),0,0,q,false);for(const q of[.02,-.02])O(e,.045,v.videl?'#8a949e':'#c0392b',0,-.03,q).scale.z=.45;
  const zas=add(e,new T.BoxGeometry(.58,.42,.1),new T.MeshBasicMaterial({visible:false}),0,0,0,false),q={vy:v,e,g,y0:1.0+i*.08,f:i*1.7,o:zas,det:()=>`<b>${ues(v.n)}</b><br>Výstup k prohlédnutí<dl><dt>Místnost</dt><dd>${ues(mv(v.id))}</dd><dt>Připraveno</dt><dd>${ues(v.kdy)}</dd></dl><p style="margin:8px 0 0;color:var(--s)">Kliknutím obálku otevřete.</p>`};zas.userData.q=q;cile.push(zas);obl.push(q)})}
function krokObl(t){
  for(const q of obl){
    const o_=otev===q;
    q.e.position.y=q.y0+(klid?0:Math.sin(t*1.6+q.f)*.035)+(o_?.25:0);
    const c=q.e.scale.x+((o_?1.7:1)-q.e.scale.x)*.15;
    q.e.scale.setScalar(c)
  }
}
const ukazSoubor=async c=>{
  if(!await posliApi('ukaz',{cesta:c}))alert('Soubor už na svém místě není nebo ho nejde ukázat.')
};
function otevriVy(q){
  if(otev===q){
    zabal();
    return
  }
  if(otev)zabal();
  ukaz(null);
  otev=q;
  const v=q.vy;
  v.videl=true;
  stavV(v);
  kr.replaceChildren();
  const h=ue('header'),n=ue('b','',v.n),bt=ue('button','','Zavřít');
  h.style.background='#7a5a16';
  n.append(ue('span','',`Výstup pro vás · ${mv(v.id)}`));
  h.append(n,bt);
  bt.onclick=zabal;
  const dl=ue('dl'),radek=(a,x)=>{
    const e=ue('dd');
    e.append(x);
    dl.append(ue('dt','',a),e)
  };
  radek('Soubor',v.soubor);
  radek('Složka',v.cesta+'/');
  radek('Připraveno',v.kdy);
  if(v.kdo)radek('Sezení',v.kdo);
  const tl=ue('div','tl'),a2=ue('button','','Ukázat soubor'),kp=ue('button','','Zkopírovat cestu'),
    ho=ue('button','','Mám prohlédnuto');
  a2.onclick=()=>ukazSoubor(v.cesta+'/'+v.soubor);
  kp.onclick=async()=>{
    const c=v.cesta+'/'+v.soubor;
    try{await navigator.clipboard.writeText(c)}catch{
      const x=ue('textarea');
      x.value=c;
      kr.append(x);
      x.select();
      document.execCommand('copy');
      x.remove()
    }
    kp.textContent='Zkopírováno'
  };
  ho.onclick=()=>{
    v.hotovo=true;
    stavV(v);
    zabal();
    q.g.remove(q.e);
    cile.splice(cile.indexOf(q.o),1);
    obl.splice(obl.indexOf(q),1);
    if(!VY[v.id].some(x=>!x.hotovo))q.g.parent?.remove(q.g);
    podpis=podpisD();
    if(zam===mv(v.id))obsahPa(zam);
    komun()
  };
  tl.append(a2,kp,ho);
  kr.append(h,dl,tl);
  kr.classList.remove('o');
  void kr.offsetWidth;
  kr.classList.add('o');
  umistiKr();
  a2.focus({preventScroll:true})
}
// ---------- komunikátor: co čeká na člověka ----------
const kb=document.getElementById('kb'),kw=document.getElementById('kw');
let zvuk=true,ac=null;
const LS={get(k,v){
  try{return JSON.parse(localStorage.getItem('agent-rooms:'+k))??v}catch{return v}
},set(k,v){
  try{localStorage.setItem('agent-rooms:'+k,JSON.stringify(v))}catch{}
}};
const ODL=new Map(Object.entries(LS.get('odlozene',{})).filter(([,d])=>d>Date.now())),
  ulozOdl=()=>LS.set('odlozene',Object.fromEntries(ODL));
// Vyřízeno: dotaz zmizí, dokud se sezení nezeptá znovu (klíč nese čas dotazu). Jen u věcí, které samy nezmizí jako PR.
let HOT=LS.get('vyrizene',[]);
const vyridit=x=>{
  HOT=[x.k,...HOT].slice(0,300);
  LS.set('vyrizene',HOT);
  obnovScenu()
},lzeVyridit=x=>/^(chce|stoji):/.test(x.k||'');
let jineO=false;
const zitra=()=>{
  const d=new Date();
  d.setDate(d.getDate()+1);
  d.setHours(6,0,0,0);
  return+d
};
let VID=LS.get('vystupy',{});
const stavV=v=>{
  VID[v.k]=v.hotovo?2:1;
  LS.set('vystupy',VID)
};
function ukolyMe(){
  const u=UK_.filter(x=>!HOT.includes(x.k)).map(x=>({...x,id:x.pid,key:x.k,m:mv(x.pid)}));
  for(const id in VY)for(const v of VY[id])if(!v.hotovo)
   u.push({t:'Prohlédnout',n:v.n,p:`${mv(id)||'mimo projekty'} · ${v.kdy}${v.videl?' · otevřeno':''}`,m:mv(id),vy:v,id,key:'vy:'+v.k});
  return u
}
// přepínač účtů: Vše, účty GitHubu a Ostatní (sezení a výstupy, které účet GitHubu nepotřebují)
let UCT=LS.get('ucet','');
const uctu=x=>x.ucet||'Ostatní';
function tlVyr(x){
  const b=ue('button','od','Vyřízeno');
  b.setAttribute('aria-label','Vyřízeno: '+x.n);
  b.onclick=()=>vyridit(x);
  return b
}
function komun(){
  const vse=ukolyMe();
  let u=vse.filter(x=>!ODL.has(x.key)),od=vse.filter(x=>ODL.has(x.key));
  souhrn();
  const nal=u.filter(x=>x.t!=='Prohlédnout').length,kpr=u.length-nal;
  kb.classList.toggle('ce',!!nal);
  kb.querySelector('.po').textContent=nal;
  kb.querySelector('.po').style.display=nal?'':'none';
  kb.setAttribute('aria-label',`Komunikátor, čeká na vás: ${nal}, k prohlédnutí: ${kpr}`);
  if(!kw.classList.contains('o'))return;
  kw.replaceChildren();
  const p=ue('div','pa'),z=ue('button','zv',zvuk?'Zvuk zapnutý':'Zvuk vypnutý');
  z.onclick=()=>{
    zvuk=!zvuk;
    LS.set('zvuk',zvuk);
    z.textContent=zvuk?'Zvuk zapnutý':'Zvuk vypnutý';
    if(zvuk)pipni(true)
  };
  p.append(ue('h2','',nal?`Čeká na vás (${nal})`:'Nic na vás nečeká'),z);
  const hl=ue('div','hl');
  hl.append(p);
  kw.append(hl);
  const uc=[...new Set(vse.map(x=>x.ucet).filter(Boolean))].sort(),
    volby=uc.length?['',...uc,...(vse.some(x=>!x.ucet)?['Ostatní']:[])]:[''],volba=volby.includes(UCT)?UCT:'';
  if(volby.length>1){
    const g=ue('div','uct');
    g.setAttribute('role','group');
    g.setAttribute('aria-label','Účet');
    const ceka=u.filter(x=>x.t!=='Prohlédnout');
    for(const v of volby){
      const b=ue('button','',`${v||'Vše'} ${v?ceka.filter(x=>uctu(x)===v).length:nal}`);
      b.dataset.u=v;
      b.setAttribute('aria-pressed',v===volba);
      b.onclick=()=>{
        UCT=v;
        LS.set('ucet',v);
        if(podpisD()!==podpis){
          obnovScenu();
          podpis=podpisD()
        }
        komun();
        kw.scrollTop=0;
        kw.querySelector(`.uct [data-u="${v}"]`)?.focus()
      };
      g.append(b)
    }
    hl.append(g)
  }
  if(volba){
    u=u.filter(x=>uctu(x)===volba);
    od=od.filter(x=>uctu(x)===volba);
    if(volba!=='Ostatní')kw.append(ue('p','',`V prohlížeči buďte na GitHubu přihlášení jako ${volba.replace('-','\u2011')}.`));
    if(!u.length)kw.append(ue('p','','Tady na vás nic nečeká.'))
  }
  for(const t of['Rozhodnout','Zkontrolovat','Odpovědět','Prohlédnout']){
    const l=u.filter(x=>x.t===t);
    if(!l.length)continue;
    kw.append(ue('h3','',`${t} (${l.length})`));
    if(l.some(x=>x.ucet)&&new Set(u.map(x=>x.ucet).filter(Boolean)).size>1)
     kw.append(ue('p','','Když GitHub ukáže chybu 404, přepněte v prohlížeči na účet uvedený u položky.'));
    const ul=ue('ul');
    for(const x of l){
      const li=ue('li'),b=ue('button');
      b.append(ue('b','',x.n),ue('small','',x.p));
      if(x.ucet&&!volba)b.append(ue('small','uc',`Účet GitHubu: ${x.ucet}`));
      b.onclick=()=>dojdi(x);
      li.append(b);
      if(x.url)li.append(odkaz(x.url,x.jak||'Otevřít'));
      const oz=ue('button','od','Odložit');
      oz.setAttribute('aria-label','Odložit do zítřka: '+x.n);
      oz.onclick=()=>{
        ODL.set(x.key,zitra());
        ulozOdl();
        obnovScenu()
      };
      li.append(oz);
      if(lzeVyridit(x))li.append(tlVyr(x));
      ul.append(li)
    }
    kw.append(ul)
  }
  const ji=volba&&volba!=='Ostatní'?[]:(D.jinde||[]).filter(x=>!HOT.includes(x.k));
  if(ji.length){
    const h=ue('button','jine',`Z jiného účtu Claude (${ji.length})`);
    h.setAttribute('aria-expanded',jineO);
    h.onclick=()=>{
      jineO=!jineO;
      komun();
      kw.querySelector('.jine').focus()
    };
    kw.append(h);
    if(jineO){
      kw.append(ue('p','',
        'Tyhle dotazy patří sezením účtu, který teď v aplikaci není přihlášený. Nejdou odsud otevřít a mohou být už vyřízené, proto se nepočítají.'));
      const ul=ue('ul');
      for(const x of ji){
        const li=ue('li'),b=ue('button');
        b.append(ue('b','',x.n),ue('small','',x.p));
        b.onclick=()=>dojdi({...x,id:x.pid});
        li.append(b,tlVyr(x));
        ul.append(li)
      }
      kw.append(ul)
    }
  }
  if(od.length){
    kw.append(ue('h3','',`Odloženo do zítřka (${od.length})`));
    const ul=ue('ul');
    for(const x of od){
      const li=ue('li'),b=ue('button');
      b.append(ue('b','',x.n));
      b.onclick=()=>dojdi(x);
      const vr=ue('button','od','Vrátit');
      vr.onclick=()=>{
        ODL.delete(x.key);
        ulozOdl();
        obnovScenu()
      };
      li.append(b,vr);
      ul.append(li)
    }
    kw.append(ul)
  }
  kw.append(ue('p','','Klepnutím se přenesete do místnosti. Rozhoduje se vždy až na GitHubu nebo v sezení, nikdy tady.'))
}
function pipni(otv){
  if(!zvuk)return;
  try{
    ac??=new(window.AudioContext||window.webkitAudioContext)();
    const t=ac.currentTime+.02;
    (otv?[0,.085,.17]:[0]).forEach((d,i)=>{
      const o_=ac.createOscillator(),g=ac.createGain();
      o_.type='triangle';
      o_.frequency.setValueAtTime(otv?1500+i*330:1500,t+d);
      o_.frequency.linearRampToValueAtTime(otv?2150+i*330:900,t+d+.06);
      g.gain.setValueAtTime(0,t+d);
      g.gain.linearRampToValueAtTime(.06,t+d+.01);
      g.gain.linearRampToValueAtTime(0,t+d+.075);
      o_.connect(g).connect(ac.destination);
      o_.start(t+d);
      o_.stop(t+d+.09)
    })
  }catch{}
}
function komunikator(ot){
  if(ot===kw.classList.contains('o'))return;
  kb.setAttribute('aria-expanded',ot);
  pipni(ot);
  kw.classList.toggle('o',ot);
  if(ot){
    if(otev)zabal();
    zavriKartu();
    kh.classList.remove('o');
    kz.setAttribute('aria-expanded',false);
    kw.style.setProperty('--vy',o.clientHeight+'px');
    komun()
  }
}
kb.onclick=()=>komunikator(!kw.classList.contains('o'));
// projekt, který ve 3D zrovna není, se tam přidá a zůstane do konce práce s oknem
function naMistnost(id){
  if(id==='klubovna'||!id){
    if(zam!=='Klubovna')priblizit('Klubovna');
    return true
  }
  const n=mv(id);
  if(!n)return false;
  seznam(false);
  if(!mis[n]){
    pripnute.add(id);
    if(pripnute.size>4)pripnute.delete([...pripnute][0]);
    vyberMistnosti();
    postav();
    podpis=podpisD()
  }
  if(zam!==n)priblizit(n);
  return true
}
function dojdi(x){
  komunikator(false);
  if(!naMistnost(x.id)){
    if(adresaOk(x.url))location.href=x.url;
    return
  }
  setTimeout(()=>{
    if(x.pr){
      const q=najdiPR(x.pr);
      if(q&&otev!==q)rozbal(q)
    }else if(x.ag){
      const q=ag.find(q=>q.id===x.ag);
      if(q)karta(q.j)
    }else if(x.vy){
      const q=obl.find(q=>q.vy===x.vy);
      if(q&&otev!==q)otevriVy(q)
    }
  },klid?0:820)
}
// ---------- knihovna deníků ----------
const kh=document.getElementById('kh'),kt=document.getElementById('kt'),kc=document.getElementById('kc'),
  kx=document.getElementById('kx');
let kniha=null;
function kresliKnihovnu(){
  kh.querySelectorAll('.pl').forEach(x=>x.remove());
  const BK=['#7a2f2a','#234f6b','#3d6247','#6d4a7c','#8a5a1e','#2f3e5c','#7d3f55','#4b4238','#1f6660'];
  let pl=null,sir=0;
  DENIKY.forEach((d,i)=>{
    const w=Math.round(14+Math.min(9,d.v/20));
    if(!pl||sir+w+1>292){
      pl=ue('div','pl');
      kh.append(pl);
      sir=0
    }
    sir+=w+1;
    const b=ue('button','kn_',d.j);
    b.style.cssText=`width:${w}px;height:${64+(i*7)%15}px;background-color:${BK[i%9]}`;
    b.setAttribute('aria-label',`Deník: ${d.j}, ${d.r}`);
    d.b=b;
    d.ob=BK[i%9];
    const uk=()=>{
        kt.replaceChildren(ue('b','',d.j),ue('span','',d.r),ue('span','',`${d.n} zápisů${d.p?`, poslední ${d.p}`:''}`));
        kt.style.display='block';
        const r1=b.getBoundingClientRect(),r2=o.getBoundingClientRect();
        kt.style.left=Math.max(6,kh.getBoundingClientRect().left-r2.left-208)+'px';
        kt.style.top=r1.top-r2.top+8+'px'
      },sk_=()=>kt.style.display='none';
    b.onpointerenter=b.onfocus=uk;
    b.onpointerleave=b.onblur=sk_;
    b.onclick=()=>{
      sk_();
      cti(d)
    };
    pl.append(b)
  })
}
const kz=document.getElementById('kz'),
  zasuvka=z=>{
    kh.classList.toggle('o',z);
    kz.setAttribute('aria-expanded',z);
    if(z){
      komunikator(false);
      zavriKartu()
    }
  };
kz.onclick=()=>zasuvka(!kh.classList.contains('o'));
const inl=(e,t)=>{
  t.split(/(\*\*[^*]+\*\*|`[^`]+`)/).forEach(x=>{
    if(x.startsWith('**')&&x.length>4)
     e.append(ue('b','',x.slice(2,-2)));
    else if(x.startsWith('`')&&x.length>2)e.append(ue('code','',x.slice(1,-1)));else e.append(x)
  });
  return e
};
function cti(d){
  if(otev)zabal();
  ukaz(null);
  kniha=d;
  d.b.classList.add('vy');
  kx.replaceChildren();
  const kn=document.getElementById('kn');
  kn.style.setProperty('--ob',d.ob);
  kn.querySelector('.hl b').textContent=`Deník: ${d.j}, ${d.r}`;
  const ti=ue('div','ti');
  ti.append(ue('b','',d.j),ue('p','',d.r));
  if(d.z.length){
    ti.append(ue('p','',`${d.n} zápisů, poslední ${d.p}. Tady je posledních ${d.z.length}, nejnovější první.`));
    if(d.c){
      const b=ue('button','','Ukázat soubor');
      b.onclick=()=>ukazSoubor(d.c);
      ti.append(b)
    }
  }else ti.append(ue('p','','V deníku zatím není zápis s datem.'));
  kx.append(ti);
  for(const[h,t]of d.z){
    kx.append(inl(ue('h3'),h));
    for(const l of t.replace(/([^\n])\n(?!\s*(?:[-*]\s|\d+\.\s|#|>|\||\n|```))\s*/g,'$1 ').split('\n')){
      if(!l.trim()||/^[|\s:-]+$/.test(l))continue;
      const m=l.match(/^(\s*)(?:[-*]|\d+\.)\s+(.*)/);
      kx.append(m?inl(ue('p',m[1].length>1?'o_ d':'o_','• '),m[2].replace(/^\[[ x]\] /,'')):inl(ue('p'),l.replace(/^#+ /,'').replace(/^>\s?/,'').replace(/^\*(.+)\*$/,'$1')))
    }
  }
  setTimeout(()=>{
    if(kniha!==d)return;
    kc.classList.add('o');
    kx.scrollLeft=0;
    strana(0);
    kx.focus({preventScroll:true})
  },klid?0:230)
}
const krokS=()=>kx.clientWidth+68;
function strana(k){
  const n=Math.max(1,Math.round((kx.scrollWidth+68)/krokS())),i=Math.max(0,Math.min(n-1,Math.round(kx.scrollLeft/krokS())+k));
  kx.scrollLeft=i*krokS();
  const[a,s_,b]=kc.querySelectorAll('.li>*');
  s_.textContent=`${i+1} / ${n}`;
  a.style.visibility=i?'':'hidden';
  b.style.visibility=i<n-1?'':'hidden'
}
function vratKnihu(){
  if(!kniha)return;
  const b=kniha.b;
  b.classList.remove('vy');
  kc.classList.remove('o');
  kniha=null;
  b.focus({preventScroll:true})
}
{
  const[a,,b]=kc.querySelectorAll('.li>*');
  a.onclick=()=>strana(-1);
  b.onclick=()=>strana(1);
  kc.querySelector('.hl button').onclick=vratKnihu;
  kc.onclick=e=>{
    if(e.target===kc)vratKnihu()
  };
  kc.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='PageDown'){
      strana(1);
      e.preventDefault()
    }
    if(e.key==='ArrowLeft'||e.key==='PageUp'){
      strana(-1);
      e.preventDefault()
    }
    if(e.key==='Tab'){
      const l=[...kc.querySelectorAll('button')].filter(x=>x.style.visibility!=='hidden'),i=l.indexOf(document.activeElement);
      e.preventDefault();
      l[(i+(e.shiftKey?-1:1)+l.length)%l.length].focus()
    }
  });
  kx.addEventListener('wheel',e=>{
    e.preventDefault();
    const n=Date.now();
    if(n-(kx._t||0)>350&&Math.abs(e.deltaY+e.deltaX)>8){
      kx._t=n;
      strana(e.deltaY+e.deltaX>0?1:-1)
    }
  },{passive:false})
}
// ---------- karta agenta ----------
const ka=document.getElementById('ka');
let kdoK=null;
const BS={pr:['#d8f0e2','#10492c'],ce:['#fbe3b4','#4a3203'],st:['#f8d5d2','#6d1a14'],vo:['#e6e9ec','#3b444c']};
function zavriKartu(){
  kdoK=null;
  ka.classList.remove('o')
}
function karta(j){
  const q=ag.find(a=>a.j===j);
  if(!q)return;
  if(otev)zabal();
  ukaz(null);
  komunikator(false);
  kh.classList.remove('o');
  kz.setAttribute('aria-expanded',false);
  kdoK=j;
  const po=ka.scrollTop;
  ka.replaceChildren();
  const h=ue('div','za'),n=ue('div'),za=ue('button','hb','Zavřít');
  n.append(ue('h2','',q.j),ue('small','',q.r));
  za.onclick=zavriKartu;
  h.append(n,za);
  const t=ue('div','te_'),st=ue('span','stv',ST[q.s]+(q.t?`, ${cas(q.t)}`:''));
  st.style.cssText=`background:${BS[q.s][0]};color:${BS[q.s][1]}`;
  st.id='kst';
  t.append(st);
  if(q.du&&q.s!=='vo')t.append(ue('p','',q.du));
  const rd=(a,...x)=>{
    t.append(ue('h3','',a));
    x.forEach(y=>t.append(typeof y==='string'?ue('p','',y):y))
  };
  if(q.s!=='vo'){
    rd('Úkol',q.u);
    rd('Kde',`${q.mn}, běží v ${NN[q.ai]}${q.m?` (${q.m})`:''}`);
    rd('Zadal',q.zadal);
    const kk=(q.kroky||[]).slice(-7);
    if(kk.length){
      const e=ue('div','kr_');
      kk.forEach(([z,x])=>e.append(ue('div','',(z==='ok'?'✓ ':z==='ne'?'✕ ':'… ')+x)));
      rd('Poslední kroky',e)
    }
  }else rd('Poslední běh',q.nap||'Žádný běh nemám doložený.');
  const id=mis[q.mn]?.id,vy=(id&&VY[id]||[]).filter(v=>!v.hotovo);
  if(vy.length&&q.s!=='vo'){
    const ul=ue('ul');
    ul.style.cssText='list-style:none;margin:0;padding:0';
    vy.forEach(v=>{
      const li=ue('li'),b=ue('button','hb',v.n);
      b.style.cssText='margin:2px 0;white-space:normal;text-align:left';
      b.onclick=()=>{
        zavriKartu();
        dojdi({m:q.mn,id,vy:v})
      };
      li.append(b);
      ul.append(li)
    });
    rd('Výstupy v místnosti',ul)
  }
  const den=q.k&&DENIKY.find(d=>d.k===q.k),po_=den&&den.z[0];
  if(po_)rd('Poslední zápis v deníku',po_[0]);
  const tl=ue('div','tl_'),bt=(x,f)=>{
    const b=ue('button','hb',x);
    b.onclick=f;
    tl.append(b)
  };
  if(den)bt('Otevřít deník',()=>cti(den));
  if(q.url)tl.append(Object.assign(odkaz(q.url,'Otevřít sezení'),{className:'hb od_'}));
  if(zam!==q.mn)bt('Přiblížit místnost',()=>{priblizit(q.mn)});
  t.append(tl);
  ka.append(h,t);
  ka.classList.add('o');
  ka.scrollTop=po
}
// ---------- souhrn, stáří dat, hledání, seznam ----------
const $=i=>document.getElementById(i),sv=$('sv');
let sfl='vse';
const PL=(n,a,b,c)=>n===1?a:n>1&&n<5?b:c;
function souhrn(){
  const p=ag.filter(q=>q.s==='pr').length,u=ukolyMe().filter(x=>!ODL.has(x.key)),
    ro=u.filter(x=>x.t==='Rozhodnout'||x.t==='Odpovědět').length,ch=u.filter(x=>x.t==='Zkontrolovat').length;
  sv.replaceChildren();
  const b=(n,t,c,f,ti)=>{
    const e=ue('button',c);
    e.append(ue('b','',String(n)),' '+t);
    e.title=ti;
    e.onclick=f;
    sv.append(e)
  };
  if(!D)return;
  if(ro)b(ro,PL(ro,'čeká na vás','čekají na vás','čeká na vás'),'zl',()=>komunikator(true),'Otevřít seznam úkolů');
  if(ch)b(ch,PL(ch,'problém','problémy','problémů'),'ch',()=>{seznam(true,'chyba')},'Ukázat jen problémy');
  b(p,PL(p,'pracuje','pracují','pracuje'),'',()=>seznam(true,'pr'),'Ukázat, kde se pracuje');
  if($('sz').classList.contains('o'))kresliSeznam()
}
const pred=t=>{
  const s_=Math.max(0,Math.round(Date.now()/1000-t));
  return!t?'zatím nikdy':s_<60?`před ${s_} s`:s_<3600?`před ${Math.floor(s_/60)} min`:s_<172800?`před ${Math.floor(s_/3600)} h`:`před ${Math.floor(s_/86400)} dny`
};
function stari(){
  const d=$('da');
  if(!D){
    d.textContent='Načítám data…';
    return
  }
  const s_=Date.now()/1000-D.cas,v=D.zdroje.filter(z=>z.ok===false),spi=s_>45;
  d.textContent=spi?`Data stojí ${pred(D.cas).replace('před ','už ')}`:v.length?`${v[0].n}: výpadek`:`Data ${pred(D.cas)}`;
  d.style.cssText=spi||v.length?'background:#f8d5d2;color:#6d1a14;border-color:#cf3f36':'';
  if(!$('dp').classList.contains('o'))return;
  $('dp').replaceChildren(ue('h3','','Odkud jsou data'),...D.zdroje.map(z=>{
    const p=ue('p');
    p.append(ue('b','',z.n),`: ${z.ok===null?'nesbírá se':z.ok?pred(z.t):`nejde načíst, poslední stav ${pred(z.t)}`}`);
    if(z.p)p.append(ue('br'),ue('small','',z.p));
    if(z.ok===false)p.style.color='#cf3f36';
    return p
  }),ue('p','','Plocha jen čte. Nic nespouští, neslučuje ani nenasazuje.'))
}
setInterval(stari,1000);
const popy=[['da','dp'],['lg','lp']];
for(const[a,b]of popy)$(a).onclick=()=>{
  const z=!$(b).classList.contains('o');
  popy.forEach(([x,y])=>{
    $(y).classList.remove('o');
    $(x).setAttribute('aria-expanded',false)
  });
  $(b).classList.toggle('o',z);
  $(a).setAttribute('aria-expanded',z);
  stari()
};
addEventListener('pointerdown',e=>{
  if(lvId&&!e.target.closest('#lvp,.lv'))lvZavri();
  if(!e.target.closest('.hw')){
    document.querySelectorAll('.pop.o').forEach(x=>x.classList.remove('o'));
    popy.forEach(([x])=>$(x).setAttribute('aria-expanded',false))
  }
});
const bezd=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),hle=$('hq'),hp=$('hp');
function hledej(){
  const x=bezd(hle.value.trim());
  hp.replaceChildren();
  if(!x){
    hp.classList.remove('o');
    return
  }
  const v=[];
  v.push(['Klubovna','volní agenti',()=>{
    seznam(false);
    if(zam!=='Klubovna')priblizit('Klubovna')
  }]);
  for(const d of DATA)v.push([d.n,`projekt · ${d.org}`,()=>naMistnost(d.id)]);
  for(const q of ag)v.push([q.j,`${q.r} · ${ST[q.s]}`,()=>{
    seznam(false);
    karta(q.j)
  }]);
  for(const id in PRS)for(const p of PRS[id])v.push([`PR ${p.c}: ${p.n}`,`${mv(id)} · ${KB[p.s][1]}`,()=>dojdi({m:mv(id),id,pr:p.repo+'#'+p.c})]);
  for(const id in VY)for(const y of VY[id])if(!y.hotovo)v.push([y.n,`výstup · ${mv(id)}`,()=>dojdi({m:mv(id),id,vy:y})]);
  for(const d of DENIKY)if(!ag.some(q=>q.k===d.k))v.push([d.j,`${d.r} · deník`,()=>cti(d)]);
  const l=v.filter(([a,b])=>bezd(a+' '+b).includes(x)).sort((a,b)=>bezd(b[0]).startsWith(x)-bezd(a[0]).startsWith(x)).slice(0,9),
    ul=ue('ul');
  for(const[a,b,f]of l){
    const li=ue('li'),t=ue('button');
    t.append(ue('b','',a),ue('br'),ue('small','',b));
    t.onclick=()=>{
      hp.classList.remove('o');
      hle.value='';
      f()
    };
    li.append(t);
    ul.append(li)
  }
  hp.append(l.length?ul:ue('p','','Nic takového tu není.'));
  hp.classList.add('o')
}
hle.oninput=hledej;
hle.onkeydown=e=>{
  const l=[...hp.querySelectorAll('button')];
  if(e.key==='Enter')l[0]?.click();
  if(e.key==='ArrowDown'){
    l[0]?.focus();
    e.preventDefault()
  }
  if(e.key==='Escape'){
    hle.value='';
    hledej();
    hle.blur();
    e.stopPropagation()
  }
};
hp.onkeydown=e=>{
  const l=[...hp.querySelectorAll('button')],i=l.indexOf(document.activeElement);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    (l[i+(e.key==='ArrowDown'?1:-1)]||hle).focus();
    e.preventDefault()
  }
};
addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();
    hle.focus()
  }
});
function seznam(z,f){
  if(f)sfl=f;else if(z)sfl='vse';
  $('sz').classList.toggle('o',z);
  $('zs').setAttribute('aria-pressed',z);
  $('z3').setAttribute('aria-pressed',!z);
  if(z){
    komunikator(false);
    zabal();
    ukaz(null);
    kresliSeznam()
  }
}
$('z3').onclick=()=>seznam(false);
$('zs').onclick=()=>seznam(true);
function kresliSeznam(){
  const e=$('sz');
  e.replaceChildren();
  const u=ukolyMe().filter(x=>!ODL.has(x.key)),
    F={vse:'Všechny projekty',vy:'Čekají na mě',chyba:'S problémem',pr:'Pracuje se',roz:'Rozpracované bez agenta'},
    vid=NEJ().map(d=>{
      const id=d.id,l=d.l,t=u.filter(x=>x.id===id&&x.t!=='Prohlédnout');
      return{id,d,l,t,ro:t.some(x=>x.t==='Rozhodnout'),ch:t.some(x=>x.t==='Zkontrolovat')}
    }),ano=(v,f)=>f==='vse'||f==='vy'&&v.ro||f==='chyba'&&v.ch||f==='roz'&&!v.l.length||v.l.some(q=>q.s===f);
  const fr=ue('div','fr');
  for(const f in F){
    const n=vid.filter(v=>ano(v,f)).length,b=ue('button','hb',`${F[f]} (${n})`);
    b.setAttribute('aria-pressed',sfl===f);
    b.onclick=()=>{
      sfl=f;
      kresliSeznam()
    };
    fr.append(b)
  }
  e.append(fr);
  const tb=ue('table'),hl=ue('tr');
  ['Projekt','Agenti','Otevřené PR','Čeká na vás nebo stojí'].forEach(x=>{
    const h=ue('th','',x);
    h.scope='col';
    hl.append(h)
  });
  tb.append(hl);
  for(const v of vid.filter(v=>ano(v,sfl)).sort((a,b)=>b.ro-a.ro||b.ch-a.ch)){
    const tr=ue('tr',v.ro?'ce':v.ch?'er':''),
      td=(...x)=>{
        const c=ue('td');
        c.append(...x);
        tr.append(c);
        return c
      },
      bt=(x,f)=>{
        const b=ue('button');
        b.append(...x);
        b.onclick=f;
        return b
      };
    td(bt([ue('b','',v.d.n),...(v.d.lv?[ue('i','lvs','⇧ návrh vzhledu')]:[])],()=>naMistnost(v.id)),
      ue('small','',`${v.d.org} · ${v.l.some(q=>q.s==='pr')?'pracuje se':v.d.kdy?`naposledy ${v.d.kdy}`:'teď se nepracuje'}`));
    td(...(v.l.length?v.l.map(q=>bt([ue('i','b '+q.s),`${q.j}, ${ST[q.s]}, ${cas(q.t)}`],()=>{
      naMistnost(v.id);
      setTimeout(()=>karta(q.j),klid?0:300)
    })):['nikdo']));
    td(...(PRS[v.id].length?PRS[v.id].slice(0,6).map(p=>{
      const i=ue('i','zn',ZK[p.s]);
      i.style.background=KB[p.s][0];
      return bt([i,`${p.c} ${p.n.length>62?p.n.slice(0,60)+'…':p.n}`],()=>dojdi({m:v.d.n,id:v.id,pr:p.repo+'#'+p.c}))
    }).concat(PRS[v.id].length>6?[ue('small','',`a dalších ${PRS[v.id].length-6}`)]:[]):['žádný']));
    td(...(v.t.length?v.t.map(x=>bt([x.n],()=>{
      seznam(false);
      dojdi(x)
    })):['nic']))
    tb.append(tr)
  }
  e.append(tb)
}
let jmena=true;
jmena=LS.get('jmena',true);
const jt=$('jt');
function nastavJmena(){
  o.classList.toggle('bezjmen',!jmena);
  jt.setAttribute('aria-pressed',jmena);
  jt.textContent=jmena?'Skrýt jména':'Ukázat jména'
}
jt.onclick=()=>{
  jmena=!jmena;
  LS.set('jmena',jmena);
  nastavJmena()
};
// ---------- co je nového od poslední návštěvy ----------
let navsteva=LS.get('navsteva',0)||Date.now()/1000-86400;
function novinky(){
  const e=$('nv'),l=(D?.nove||[]).filter(x=>x.kdy>navsteva);
  $('t2').textContent=l.length?`Co je nového (${l.length})`:'Co je nového';
  const d=new Date(navsteva*1000),po=e.scrollTop;
  e.replaceChildren(ue('p','',
    (l.length?'Od poslední návštěvy ':'Nic nového od poslední návštěvy ')+d.toLocaleString('cs-CZ',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})+(l.length?':':'.')));
  if(!l.length)return;
  const ul=ue('ul');
  for(const x of l.slice(0,40)){
    const li=ue('li'),b=ue('button'),t=ue('span'),i=ue('b','',({ok:'✓',vy:'✉',ag:'●'})[x.z]);
    i.style.color=({ok:'#2c9a62',ag:'#1f9d63'})[x.z]||'var(--s)';
    t.append(ue('b','',x.n),ue('small','',`${x.cas} · ${x.p}`));
    b.append(i,t);
    b.onclick=()=>{
      if(!(x.pid&&naMistnost(x.pid))&&adresaOk(x.url))window.open(x.url,'_blank','noopener')
    };
    li.append(b);
    ul.append(li)
  }
  if(l.length>40)ul.append(ue('li','',`…a dalších ${l.length-40}`));
  const h=ue('button','hb','Mám přečteno');
  h.onclick=()=>{
    navsteva=Date.now()/1000;
    LS.set('navsteva',navsteva);
    novinky()
  };
  e.append(ul,h);
  e.scrollTop=po
}
const zal=n=>{
  nb.classList.toggle('no',n);
  $('t1').setAttribute('aria-pressed',!n);
  $('t2').setAttribute('aria-pressed',n)
};
$('t1').onclick=()=>zal(false);
$('t2').onclick=()=>zal(true);
novinky();
let prenos_=false;
const paprsky=[];
const paprT=tex(256,256,(c,w,h)=>{
  c.clearRect(0,0,w,h);
  for(let i=0;i<120;i++){
    const x=rnd()*w,q=c.createLinearGradient(0,0,0,h),a=.25+rnd()*.7;
    q.addColorStop(0,'rgba(255,255,255,0)');
    q.addColorStop(.3,`rgba(${rnd()>.3?'60,165,250':'255,214,120'},${a})`);
    q.addColorStop(.75,`rgba(70,175,255,${a})`);
    q.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=q;
    c.fillRect(x,0,1+rnd()*5,h)
  }
});
paprT.wrapS=T.RepeatWrapping;
// přenosový paprsek: smer 1 = agent mizí, -1 = agent se zhmotní
function paprsek(q,smer_,zp_=0){
  const g=G(S);
  q.g.parent.updateWorldMatrix(true,false);
  g.position.copy(q.g.parent.position).add(q.g.position);
  const val=[];
  for(const[R1,o_]of[[.5,.95],[.36,.8]]){
    const m=add(g,new T.CylinderGeometry(R1,R1,2.5,32,1,true),
      new T.MeshBasicMaterial({map:paprT,transparent:true,opacity:0,side:2,depthWrite:false}),0,1.25,0,false);
    m.receiveShadow=false;
    val.push([m,o_])
  }
  const n=260,po=new Float32Array(n*3),se=[];
  for(let i=0;i<n;i++)se.push([rnd()*6.283,Math.sqrt(rnd())*.42,rnd(),.4+rnd()]);
  const ge=new T.BufferGeometry();
  ge.setAttribute('position',new T.BufferAttribute(po,3));
  const j=new T.Points(ge,new T.PointsMaterial({color:0xffd766,size:.085,transparent:true,opacity:0,depthWrite:false}));
  j.frustumCulled=false;
  g.add(j);
  const di=add(g,new T.CircleGeometry(.56,36),
    new T.MeshBasicMaterial({color:0xaee6ff,transparent:true,opacity:0,depthWrite:false}),0,.035,0,false);
  di.rotation.x=-Math.PI/2;
  q.g.traverse(m=>{
    if(m.isMesh&&m!==q.g.userData.zas){
      m.material=m.material.clone();
      m.material.transparent=true;
      m.material.opacity=smer_>0?1:0;
      m.castShadow=false
    }
  });
  q.b.style.opacity=smer_>0?1:0;
  paprsky.push({g,val,j,se,po,di,q,s:smer_,t:performance.now()+zp_})
}
const DP=1700;
function krokPaprsku(){
  for(let i=paprsky.length;i--;){
    const e=paprsky[i],k=(performance.now()-e.t)/DP;
    if(k<0)continue;
    const u=Math.min(1,k),z=Math.sin(u*Math.PI);
    for(const[m,o_]of e.val){
      m.material.opacity=Math.min(1,z*1.5)*o_;
      m.rotation.y+=.05*(m===e.val[0][0]?1:-1.6)
    }
    e.di.material.opacity=z*.75;
    e.j.material.opacity=Math.min(1,z*1.7);
    e.se.forEach(([a,R_,y,v],n)=>{
      e.po[n*3]=Math.cos(a+u*2)*R_;
      e.po[n*3+1]=((y+u*v*1.4)%1)*2.1;
      e.po[n*3+2]=Math.sin(a+u*2)*R_
    });
    e.j.geometry.attributes.position.needsUpdate=true;
    const v=Math.min(1,Math.max(0,(u-.25)/.5)),op=e.s>0?1-v:v;
    e.q.g.traverse(m=>{
      if(m.isMesh&&m!==e.q.g.userData.zas)m.material.opacity=op
    });
    e.q.b.style.opacity=op;
    if(u===1){
      S.remove(e.g);
      e.g.traverse(m=>m.geometry?.dispose());
      if(e.s<0)e.q.g.traverse(m=>{
        if(m.isMesh&&m!==e.q.g.userData.zas&&!m.material.isMeshBasicMaterial){
          m.material.transparent=false;
          m.material.needsUpdate=true;
          m.castShadow=true
        }
      });
      paprsky.splice(i,1)
    }
  }
}
const kdeJe=()=>new Map(ag.map(q=>[q.kl,q.mn]));
// staví scénu znovu a kdo mezitím změnil místnost, přenese se paprskem
function prestav(){
  const pred_=kdeJe(),bylyM=new Set(zobrazene),prvni=!ag.length;
  vyberMistnosti();
  const po=new Map();
  for(const d of DATA)if(zobrazene.includes(d.id))d.l.forEach(a=>po.set(a.k||a.id,d.n));
  KLUB.slice(0,SEDADLA.length+MISTA.length).forEach(a=>po.set(a.k,'Klubovna'));
  const pryc=ag.filter(q=>po.get(q.kl)!==q.mn&&(q.mn!=='Klubovna'||po.has(q.kl))),
    sem=[...po].filter(([k,m])=>pred_.get(k)!==m&&(m!=='Klubovna'||pred_.has(k))).map(([k])=>k);
  const stavej=()=>{
    noveM=prvni?new Set():new Set(zobrazene.filter(i=>!bylyM.has(i)));
    postav();
    podpis=podpisD();
    noveM=new Set()
  };
  if(klid||prvni||document.hidden||!(pryc.length||sem.length)||pryc.length+sem.length>10){
    stavej();
    return
  }
  prenos_=true;
  pryc.forEach((q,i)=>paprsek(q,1,i*140));
  setTimeout(()=>{
    stavej();
    ag.filter(q=>sem.includes(q.kl)).forEach((q,i)=>paprsek(q,-1,300+i*140));
    setTimeout(()=>{
      prenos_=false;
      if(ceka_){
        const d=ceka_;
        ceka_=null;
        prijmi(d)
      }
    },DP+1100)
  },pryc.length?DP+pryc.length*140:0)
}
const obnovScenu=()=>{
  if(!prenos_)postav()
};
// ---------- příjem dat ----------
let podpis='',ceka_=null,verzeDeniku=0,znameVz=null;
const podpisD=()=>JSON.stringify([zobrazene.map(id=>{
  const d=DATA.find(x=>x.id===id);
  return d&&[id,d.l.map(a=>[a.id,a.s,a.j]),PRS[id].slice(0,8).map(p=>[p.repo,p.c,p.s]),
    (VY[id]||[]).filter(v=>!v.hotovo).slice(0,3).map(v=>v.k),stavM(id),podpisV(d),zhasnuto(d)]
}),KLUB.slice(0,20).map(a=>a.k),(VY.klubovna||[]).filter(v=>!v.hotovo).slice(0,3).map(v=>v.k)]);
function prijmi(d){
  if(prenos_){
    ceka_=d;
    return
  }
  const ted=Date.now()/1000,stare=new Map(ag.map(q=>[q.id,q]));
  D=d;
  VZHLED=d.postavy||{};
  KLUB=d.klub;
  UK_=d.ukoly;
  DATA=d.mistnosti.map(m=>({...m,l:[...m.l].sort((a,b)=>a.od-b.od)}));
  if(d.nezarazene.length)
   DATA.push({id:'mimo',n:'Mimo projekty',org:'',motiv:'kancelar',l:d.nezarazene,pr:[],vy:[],v:{zacalo:true,prace:5,vydani:0},
     kdy:'',vaha:1100,cesta_slozky:''});
  PRS={};
  VY={};
  const vy=(l,id)=>l.map(v=>({...v,id,videl:!!VID[v.k],hotovo:VID[v.k]===2}));
  for(const m of DATA){
    PRS[m.id]=m.pr;
    VY[m.id]=vy(m.vy,m.id);
    for(const a of m.l){
      a.t=Math.max(1,Math.round(ted-a.od));
      const s_=stare.get(a.id);
      a.krokOd=s_&&JSON.stringify(s_.kroky?.at(-1))===JSON.stringify(a.kroky?.at(-1))?s_.krokOd:performance.now()
    }
  }
  VY.klubovna=vy(d.nezarazene_vy,'klubovna');
  aktivni=DATA.filter(m=>m.l.length).map(m=>m.id);
  VZ=d.vzkazy.map(v=>({...v,klic:v.kdy+v.a+v.b+v.x}));
  const nov=znameVz?VZ.filter(v=>!znameVz.has(v.klic)):[];
  znameVz=new Set(VZ.map(v=>v.klic));
  nej=new Set(nov.map(v=>v.klic));
  nactiObrazky(d.obrazky);
  for(const m of d.mistnosti)if(NAHLED.has(m.id)&&!m.lv)NAHLED.delete(m.id);
  if(d.deniky&&d.deniky!==verzeDeniku){
    verzeDeniku=d.deniky;
    skript('plocha-deniky.js',()=>{
      DENIKY=window.PLOCHA_DENIKY||[];
      kresliKnihovnu()
    })
  }
  const byly=zobrazene.slice();
  vyberMistnosti();
  const novy=podpisD();
  zobrazene=byly.length?byly:zobrazene;
  if(novy!==podpis&&!otev)prestav();else{
    for(const q of ag){
      const a=DATA.flatMap(m=>m.l).find(a=>a.id===q.id);
      if(a)Object.assign(q,{t:a.t,kroky:a.kroky,krokOd:a.krokOd,u:a.u,du:a.du})
    }
    vypis();
    if(kdoK)karta(kdoK);
    if(zam&&mis[zam])obsahPa(zam)
  }
  nov.slice(0,3).forEach(posli);
  novinky();
  stari();
  if($('sz').classList.contains('o'))kresliSeznam();
  $('mm').textContent=DATA.length>zobrazene.length?`Dalších ${DATA.length-zobrazene.length} projektů je v seznamu`:'';
  $('mm').style.display=DATA.length>zobrazene.length?'':'none'
}
let akt=null;
function ukaz(q){
  if(akt?.b)akt.b.classList.remove('on');
  akt=q;
  if(!q){
    det.style.visibility='hidden';
    return
  }
  q.b?.classList.add('on');
  if(!q.b){
    q.vv??=new T.Vector3();
    q.o.getWorldPosition(q.vv);
    const v=q.vv.clone().project(K);
    q.sx=(v.x+1)/2*o.clientWidth;
    q.sy=(1-v.y)/2*o.clientHeight
  }
  det.innerHTML=q.det?q.det():`<b>${ues(q.j)}</b><br>${ues(q.r)}<dl><dt>Místnost</dt><dd>${ues(q.mn)}</dd><dt>Stav</dt><dd>${ST[q.s]}</dd>${q.t?`<dt>${q.s==='ce'?'Čeká':'Pracuje'}</dt><dd id="dt">${cas(q.t)}</dd>`:''}${q.u?`<dt>Úkol</dt><dd>${ues(q.u)}</dd>`:''}${q.t&&q.kroky?.length?`<dt>Poslední krok</dt><dd>${ues(q.kroky.at(-1)[1])}</dd>`:''}${q.s==='vo'?'':`<dt>Zadal</dt><dd>${ues(q.zadal)}</dd><dt>Běží v</dt><dd>${NN[q.ai]} (${ues(q.m)})</dd>`}</dl>`;
  det.style.visibility='visible';
  umisti()
}
function umisti(){
  if(!akt)return;
  const w=o.clientWidth,h=o.clientHeight;
  let x=akt.sx+58;
  if(x+270>w)x=akt.sx-328;
  det.style.transform=`translate(${Math.max(4,Math.min(x,w-274))}px,${Math.max(4,Math.min(akt.sy-40,h-det.offsetHeight-6))}px)`
}
// ---------- pohled a ovládání ----------
const ov=new OrbitControls(K,R.domElement);
ov.enableDamping=true;
ov.dampingFactor=.12;
ov.zoomToCursor=true;
ov.minPolarAngle=.12;
ov.maxPolarAngle=1.42;
ov.minDistance=4;
ov.maxDistance=160;
let rucne=false;
const smer0=new T.Vector3().setFromSphericalCoords(1,.74,.2),smer=smer0.clone();
const bub=document.createElement('div');
bub.className='r';
o.append(bub);
let let_=null;
function zaber(b,l=0){
  const P=K.position.clone(),Q=K.quaternion.clone(),c=new T.Vector3((b[0]+b[1])/2,.8,(b[2]+b[3])/2),v=new T.Vector3(),
    pr=new T.Vector3(),na=new T.Vector3();
  let d=20;
  for(let i=0;i<7;i++){
    K.position.copy(c).addScaledVector(smer,d);
    K.lookAt(c);
    K.updateMatrixWorld();
    let x0=9,x1=-9,y0=9,y1=-9;
    for(const x of[b[0],b[1]])for(const y of[0,2.9])for(const z of[b[2],b[3]]){
      if(smer.z>0&&y&&z===b[3]&&x===b[1])continue;
      v.set(x,y&&!zam&&z===b[2]&&smer.z>0?6.4:y,z).project(K);
      x0=Math.min(x0,v.x);
      x1=Math.max(x1,v.x);
      y0=Math.min(y0,v.y);
      y1=Math.max(y1,v.y)
    }
    K.matrixWorld.extractBasis(pr,na,v);
    const h=d*Math.tan(K.fov*Math.PI/360);
    c.addScaledVector(pr,((x0+x1)/2+l/2)*h*K.aspect).addScaledVector(na,(y0+y1)/2*h);
    d*=Math.max((x1-x0)/(1.9-l),(y1-y0)/1.84)
  }
  K.position.copy(P);
  K.quaternion.copy(Q);
  return{c,d}
}
function namir(plynule){
  const w_=o.clientWidth,z=zaber(zam?mis[zam].b:rozm,w_>900?2*70/w_:0);
  const cil=z.c.clone().addScaledVector(smer,z.d);
  if(plynule&&!klid)let_={t:performance.now(),p0:K.position.clone(),c0:ov.target.clone(),p1:cil,c1:z.c};else{
    let_=null;
    K.position.copy(cil);
    ov.target.copy(z.c);
    ov.update()
  }
}
function velikost(){
  const w=o.clientWidth,h=o.clientHeight;
  R.setSize(w,h);
  K.aspect=w/h;
  K.updateProjectionMatrix();
  if(!rucne)namir(false)
}
// jakmile si člověk pohled nastaví sám, změny ve scéně mu ho neruší; vrátí ho „Srovnat pohled“
let tah=0;
ov.addEventListener('change',()=>{tah=performance.now()});
ov.addEventListener('start',()=>{
  let_=null;
  rucne=true;
  ukaz(null)
});
const uhel=()=>smer.copy(K.position).sub(ov.target).normalize();
function pohled(p){
  let_&&(K.position.copy(let_.p1),ov.target.copy(let_.c1));
  if(p==='domu'){
    smer.copy(smer0);
    rucne=false;
    if(zam)priblizit(null);else namir(true);
    return
  }
  if(p==='zezadu'){
    smer.setFromSphericalCoords(1,zam?1.12:.8,Math.PI+.2);
    rucne=false;
    namir(true);
    return
  }
  rucne=true;
  const v=K.position.clone().sub(ov.target);
  if(p==='blizko'||p==='daleko')
   v.setLength(Math.min(160,Math.max(4,v.length()*(p==='blizko'?.75:1.333))));
  else v.applyAxisAngle(new T.Vector3(0,1,0),(p==='vlevo'?-1:1)*Math.PI/8);
  const c=ov.target.clone(),cil=c.clone().add(v);
  if(klid){
    K.position.copy(cil);
    ov.update()
  }else let_={t:performance.now()-350,p0:K.position.clone(),c0:c,p1:cil,c1:c.clone()}
}
document.querySelectorAll('#ov [data-p]').forEach(b=>b.onclick=()=>pohled(b.dataset.p));
const rc=new T.Raycaster(),mys=new T.Vector2();
R.domElement.addEventListener('pointermove',e=>{
  const r=R.domElement.getBoundingClientRect();
  mys.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
  rc.setFromCamera(mys,K);
  const h=rc.intersectObjects(cile,false)[0],q=h?.object.userData.q||null;
  if(q!==akt&&!(q&&q===otev))ukaz(q);
  R.domElement.style.cursor=q||(!zam&&rc.intersectObjects(Object.values(mis).map(q=>q.m),false)[0])?'pointer':'grab'
});
R.domElement.addEventListener('pointerleave',()=>ukaz(null));
let dx=0,dy=0;
R.domElement.addEventListener('pointerdown',e=>{
  dx=e.clientX;
  dy=e.clientY;
  let_=null
});
R.domElement.addEventListener('pointerup',e=>{
  if(e.button)return;
  if(Math.hypot(e.clientX-dx,e.clientY-dy)>5)return;
  const cq=rc.intersectObjects(cile,false)[0]?.object.userData.q;
  if(cq){
    if(cq.pr)rozbal(cq);else if(cq.vy)otevriVy(cq);else if(cq.znak){
      if(zam!==cq.znak)priblizit(cq.znak);else komunikator(true)
    }else if(cq.j)karta(cq.j);else ukaz(cq);
    return
  }
  if(otev){
    zabal();
    return
  }
  const h=rc.intersectObjects(Object.values(mis).map(q=>q.m),false)[0];
  const n=h?.object.userData.mistnost||null;
  if(n!==zam)priblizit(n)
});
function napis(){
  if(kdoK){
    const q=ag.find(a=>a.j===kdoK),e=document.getElementById('kst');
    if(q&&e)e.textContent=ST[q.s]+(q.t?`, ${cas(q.t)}`:'')
  }
  ag.forEach(q=>q.c.textContent=q.t?cas(q.t):'')
}
// ---------- vylepšení místnosti: značka u místnosti a okno s návrhem ----------
const lvp=$('lvp'),lvz=[];
let lvId=null,lvPin=false,lvCas=0;
const lvZnacka=(d,x,z)=>{
  if(!d.lv)return;
  const b=ue('button','lv');
  const gid='lvg'+lvz.length;
  b.innerHTML='<svg viewBox="0 0 48 52" aria-hidden="true"><defs><linearGradient id="'+gid+'" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0f8f57"/><stop offset="1" stop-color="#5be08d"/></linearGradient></defs><path d="M24 2 45 14v24L24 50 3 38V14z" fill="url(#'+gid+')" stroke="#ffe08a" stroke-width="3" stroke-linejoin="round"/><g fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"><path class="s1" d="m14 27 10-10 10 10"/><path class="s2" d="m14 38 10-10 10 10"/></g></svg>';
  b.setAttribute('aria-label',`Vylepšit místnost ${d.n}`);
  b.setAttribute('aria-haspopup','dialog');
  b.onpointerenter=()=>lvUkaz(d.id,false);
  b.onpointerleave=lvZavriPozdeji;
  b.onclick=()=>{
    if(lvId===d.id&&lvPin)lvZavri();else lvUkaz(d.id,true)
  };
  o.append(b);
  lvz.push([b,new T.Vector3(x,3.55,z),d])
};
const lvZavriPozdeji=()=>{
  clearTimeout(lvCas);
  if(!lvPin)lvCas=setTimeout(lvZavri,350)
};
function lvZavri(fokus){
  clearTimeout(lvCas);
  const id=lvId;
  lvId=null;
  lvPin=false;
  lvp.classList.remove('o');
  if(fokus)lvz.find(x=>x[2].id===id)?.[0].focus()
}
lvp.onpointerenter=()=>clearTimeout(lvCas);
lvp.onpointerleave=lvZavriPozdeji;
lvp.onkeydown=e=>{
  if(e.key==='Escape'){
    e.stopPropagation();
    lvZavri(true)
  }
};
const MIS={a:'Vlevo vzadu',b:'Vzadu uprostřed',c:'U levé stěny',d:'Vpředu'};
// zadání pro Clauda: jen se předvyplní, odešle ho člověk
function zadani(d){
  const l=d.lv,sk=D.prikaz,m=x=>x.map(([k,s,n])=>`- ${MIS[k]}: ${s?s+' → ':''}${n}`).join('\n');
  return`Navrhni vzhled místnosti projektu „${d.n}“ na mé Ploše agentů, aby odpovídal tomu, o čem projekt doopravdy je. Piš česky.\n\nID místnosti: ${d.id}\nSložka projektu: ${d.cesta_slozky}\nTeď v místnosti stojí: ${Object.values(d.kusy||{}).join(', ')||'základní vybavení'}\n${l?`\nPlocha navrhuje:\n${m(l.zmeny)}\n${l.proc?l.proc+'\n':''}`:''}\nPostup:\n1. Pravidla a katalog kusů vypíše příkaz: ${sk} katalog\n2. Přečti README, roadmapu a názvy dokumentů. Složky s přístupy, soubory .env a klíče nečti.\n3. Napiš mi návrh v pár větách (kusy, barvy, nápis na tabuli) a zeptej se, jestli ho uložit.\n4. Po mém souhlasu ho ulož příkazem: ${sk} navrh ${d.id}\n   Recept JSON přijde na vstup, vzor je v katalogu. Soubory projektu neměň.\n\nMoje přání: `
}
const doClaudu=d=>`claude://code/new?q=${encodeURIComponent(zadani(d))}&folder=${encodeURIComponent(d.cesta_slozky)}`;
function volbaVz(d,akce){
  NAHLED.delete(d.id);
  const l=d.lv;
  if(akce==='pouzit'&&l){
    d.vz=l.recept;
    d.vzz=l.zdroj;
    for(const[k,,n]of l.zmeny)(d.kusy||={})[k]=n;
    d.lv=null
  }else if(akce==='odmitnout')d.lv=null;else if(akce==='vratit'){
    d.vz=null;
    d.vzz=''
  }
  lvZavri();
  posliApi('vzhled',{akce,id:d.id}).then(ok=>{
    if(!ok)alert('Volbu vzhledu se nepodařilo uložit. Místnost se vrátí do uloženého stavu.');
    sbirej()
  });
  mel.delete(d.id);
  obnovScenu();
  podpis=podpisD();
  if(zam===d.n)obsahPa(d.n)
}
function lvUkaz(id,pin){
  clearTimeout(lvCas);
  const d=DATA.find(x=>x.id===id),l=d?.lv;
  if(!l)return;
  const jiz=lvId===id;
  lvId=id;
  lvPin=pin||jiz&&lvPin;
  if(!jiz){
    ukaz(null);
    lvKresli(d)
  }
  lvp.classList.add('o');
  lvUmisti();
  if(pin)lvp.querySelector('button,a')?.focus({preventScroll:true})
}
function lvKresli(d){
  const l=d.lv,zk=NAHLED.has(d.id);
  lvp.replaceChildren();
  lvp.setAttribute('aria-label',`Vylepšit místnost ${d.n}`);
  const h=ue('header');
  h.append(ue('b','',d.n),ue('span','',
    l.zdroj==='claude'?'Claude připravil nový vzhled':l.znovu?'Obsah projektu se změnil':'Vzhled může lépe odpovídat projektu'));
  lvp.append(h);
  const dl=ue('dl');
  for(const[k,s,n]of l.zmeny){
    dl.append(ue('dt','',MIS[k]));
    const e=ue('dd');
    if(s)e.append(ue('s','',s),' ');
    e.append(ue('b','',n));
    dl.append(e)
  }
  if(l.recept.napis){dl.append(ue('dt','','Nápis'),ue('dd','',l.recept.napis))}
  lvp.append(dl);
  const bv=[l.recept.tab,...(l.recept.koberec||[])].filter(Boolean);
  if(bv.length){
    const v=ue('div','bv');
    [...new Set(bv)].forEach(c=>{
      const i=ue('i');
      i.style.background=c;
      v.append(i)
    });
    lvp.append(v)
  }
  if(l.proc)lvp.append(ue('p','',l.proc));
  const pozd=l.zmeny.filter(([k])=>k==='b'&&d.v?.prace<10||k==='c'&&d.v?.prace<30).map(x=>x[2]);
  if(pozd.length)lvp.append(ue('p','',`Přibude až s další prací: ${pozd.join(', ')}. Náhled ukáže všechno.`));
  const t=ue('div','tl'),b=(x,f,k='')=>{
    const e=ue('button',k,x);
    e.onclick=f;
    t.append(e);
    return e
  };
  b('Použít',()=>volbaVz(d,'pouzit'),'hl_');
  const nb_=b(zk?'Zrušit náhled':'Ukázat náhled',()=>{
    const byl=NAHLED.has(d.id);
    byl?NAHLED.delete(d.id):NAHLED.set(d.id,l.recept);
    lvPin=true;
    mel.delete(d.id);
    obnovScenu();
    podpis=podpisD();
    lvKresli(d);
    lvUmisti();
    [...lvp.querySelectorAll('button')][1]?.focus()
  });
  nb_.setAttribute('aria-pressed',zk);
  const a=ue('a','','Upravit v Claude');
  a.href=doClaudu(d);
  t.append(a);
  b('Teď ne',()=>volbaVz(d,'odmitnout'));
  lvp.append(t,ue('small','','V Claude se jen předvyplní zadání, odešlete ho sami.'))
}
function lvUmisti(){
  const q=lvz.find(x=>x[2].id===lvId);
  if(!lvId)return;
  if(!q||q[0].style.display==='none'){
    if(!lvPin)lvZavri();else{
      const w=o.clientWidth;
      lvp.style.transform=`translate(${Math.max(8,w-lvp.offsetWidth-24)}px,96px)`
    }
    return
  }
  const w=o.clientWidth,h=o.clientHeight,W=lvp.offsetWidth,H_=lvp.offsetHeight;
  let x=q[0]._x+26;
  if(zam){
    lvp.style.transform=`translate(${Math.max(8,w-W-16)}px,${Math.max(8,Math.min(180,h-H_-60))}px)`;
    return
  }
  if(x+W>w-8)x=q[0]._x-W-26;
  lvp.style.transform=`translate(${Math.max(8,Math.min(x,w-W-8))}px,${Math.max(8,Math.min(q[0]._y-40,h-H_-8))}px)`
}
function krokLv(){
  for(const[b,v]of lvz){
    const z=b.style.display;
    [b._x,b._y]=poz(b,v,'-50%');
    b.style.display=zam&&zam!==b._n?'none':''
  }
  if(lvId)lvUmisti()
}
// ---------- krajina kolem místností ----------
// Denní doba se počítá z hodin počítače a polohy z nastavení (jinak se odhadne z časového pásma), roční období z měsíce. Místnosti zůstávají čitelné i v noci: tmavne hlavně okolí.
const KJ={g:null,zap:LS.get('krajina',true),podle:''};
function slunce(d){
  const[sirka,delka]=D?.poloha?.length===2?D.poloha:[45,-new Date(d.getFullYear(),0,1).getTimezoneOffset()/4],
    r=Math.PI/180,den=(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,0))/864e5,
    b=2*Math.PI*(den-81)/364,rov=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b),
    dek=23.45*r*Math.sin(2*Math.PI*(284+den)/365),h=d.getUTCHours()+d.getUTCMinutes()/60+delka/15+rov/60,u=(h-12)*15*r,
    f=sirka*r;
  return{vyska:Math.asin(Math.sin(f)*Math.sin(dek)+Math.cos(f)*Math.cos(dek)*Math.cos(u))/r,rano:h<12,
    u:Math.max(-1,Math.min(1,(h-12)/8))}
}
// výška slunce → [obloha nahoře, obzor, násobek barvy krajiny, světlo, síla světla, okolní světlo, noc 0–1]
const DOBY=r=>[[-14,'#070d22','#1c2b4d','#78829a','#d3dcf5',2.05,1.35,1],
  [-6,'#1a2654',r?'#7f7ba6':'#8c5a72','#8b8da3','#dcd4e8',2.1,1.38,.8],
  [0,'#5a78b4',r?'#f3b9a4':'#f59b62',r?'#c9b3b4':'#d3a78c',r?'#ffd2b8':'#ffb57f',2.4,1.45,.35],
  [8,'#5f9bd8',r?'#f4e3d3':'#f8dcb4','#f4e8d8','#ffe6c2',2.75,1.62,0],
  [20,'#4a90d6','#cfe7f7','#ffffff','#fff0d8',2.9,1.7,0]];
function barvyDoby(s){
  const l=DOBY(s.rano),v=s.vyska;
  if(v<=l[0][0])return l[0];
  if(v>=l[4][0])return l[4];
  let i=0;
  while(v>l[i+1][0])i++;
  const a=l[i],b=l[i+1],k=(v-a[0])/(b[0]-a[0]);
  return a.map((x,n)=>typeof x==='string'?'#'+new T.Color(x).lerp(new T.Color(b[n]),k).getHexString():x+(b[n]-x)*k)
}
const OBDOBI={zima:{zem:['#d6e0ea','#c3d1df','#e9eff5'],jeh:'#4a6b5c',list:null,cesta:'#c4c6c8',kopce:'#c3d0dc'},
  jaro:{zem:['#8fbf69','#7db05c','#a9cf7e'],jeh:'#3f7a49',list:['#9fce74','#f3c6d6','#bfdc8c'],cesta:'#cdbd98',kopce:'#7fa985'},
  leto:{zem:['#7fae55','#6f9f4b','#97bd63'],jeh:'#356b40',list:['#5d9a4a','#6fab52','#4f8a44'],cesta:'#d2c096',kopce:'#6f9a78'},
  podzim:{zem:['#a9a45c','#97934f','#c0ae68'],jeh:'#41694a',list:['#d9822b','#c9512c','#e0b13e'],cesta:'#bfa982',kopce:'#94966f'}};
const obdobi=m=>['zima','zima','jaro','jaro','jaro','leto','leto','leto','podzim','podzim','podzim','zima'][m];
function postavKrajinu(){if(KJ.g){S.remove(KJ.g);KJ.g.traverse(m=>{m.geometry?.dispose();if(m.material){m.material.map?.dispose();m.material.dispose()}})}
 let sd=11;const nh=()=>(sd=sd*16807%2147483647)/2147483647,[x0,x1,z0,z1]=rozm,cx=(x0+x1)/2,cz=(z0+z1)/2,ob=OBDOBI[KJ.ob],g=KJ.g=new T.Group();S.add(g);KJ.barvi=[];KJ.sviti=[];
 const mt=(c,e={})=>{const m=new T.MeshLambertMaterial({color:c,...e});KJ.barvi.push([m,new T.Color(c)]);return m},mez=(x,z)=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));
 // rybník vlevo vzadu, cesta od místností k obzoru
 const ry=[x0-15,cz-3,8.5,5.6],cst=z=>cx+6+Math.sin((z-z1)*.09)*5,vyska=(x,z)=>{const d=mez(x,z),k=Math.min(1,Math.max(0,(d-7)/55));let y=k*k*(9+7*Math.sin(x*.045+1.3)*Math.cos(z*.05)+4*Math.sin(x*.11+z*.07))+Math.min(1,d/12)*(.18*Math.sin(x*.5)*Math.cos(z*.43));const r=Math.hypot((x-ry[0])/ry[2],(z-ry[1])/ry[3]);if(r<1.7)y=y*Math.max(0,(r-1)/.7)-(r<1?.35*(1-r*r):0);if(z>z1){const q=Math.abs(x-cst(z));if(q<5)y*=Math.max(.0,(q-1.5)/3.5)}return y-.34};
 const n=120,ge=new T.PlaneGeometry(260,260,n,n);ge.rotateX(-Math.PI/2);ge.translate(cx,0,cz);const a=ge.attributes.position,ba=new Float32Array(a.count*3),q=new T.Color(),zm=ob.zem.map(c=>new T.Color(c)),kp=new T.Color(ob.kopce);
 for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);a.setY(i,vyska(x,z));q.copy(zm[0]).lerp(zm[1],.5+.5*Math.sin(x*.21+Math.sin(z*.17)*2)).lerp(zm[2],nh()*.35).lerp(kp,Math.min(.8,Math.max(0,(mez(x,z)-35)/70)));ba.set([q.r,q.g,q.b],i*3)}ge.setAttribute('color',new T.BufferAttribute(ba,3));ge.computeVertexNormals();
 const zem=new T.Mesh(ge,mt('#ffffff',{vertexColors:true}));zem.receiveShadow=true;g.add(zem);
 // dlážděné prostranství pod místnostmi a cesta
 const pl=new T.Shape(),X0=x0-1.6,X1=x1+1.6,Z0=-(z1+1.6),Z1=-(z0-1.6),R_=2;pl.moveTo(X0+R_,Z0);pl.lineTo(X1-R_,Z0);pl.quadraticCurveTo(X1,Z0,X1,Z0+R_);pl.lineTo(X1,Z1-R_);pl.quadraticCurveTo(X1,Z1,X1-R_,Z1);pl.lineTo(X0+R_,Z1);pl.quadraticCurveTo(X0,Z1,X0,Z1-R_);pl.lineTo(X0,Z0+R_);pl.quadraticCurveTo(X0,Z0,X0+R_,Z0);
 const dl=dlazba(KJ.ob==='zima'?'#a9aeb4':'#cbbfa6',KJ.ob==='zima'?'#8f969d':'#b5a88d',4);dl.wrapS=dl.wrapT=T.RepeatWrapping;dl.repeat.set(.16,.16);const pm=new T.Mesh(new T.ShapeGeometry(pl,8),mt('#ffffff',{map:dl}));pm.rotation.x=-Math.PI/2;pm.position.y=-.245;pm.receiveShadow=true;g.add(pm);
 const cb=[],ci=[];for(let i=0;i<=60;i++){const z=z1+1+i*1.7,x=cst(z),y=Math.max(vyska(x-1.2,z),vyska(x+1.2,z),vyska(x,z))+.07;cb.push(x-1.2,y,z,x+1.2,y,z);if(i<60)ci.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3)}const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(cb,3));cg.setIndex(ci);cg.computeVertexNormals();const cm=new T.Mesh(cg,mt(ob.cesta,{side:2}));cm.receiveShadow=true;g.add(cm);
 KJ.voda=new T.MeshBasicMaterial({color:'#6fa9d6'});const vo=new T.Mesh(new T.CircleGeometry(1,48),KJ.voda);vo.rotation.x=-Math.PI/2;vo.scale.set(ry[2]*1.02,ry[3]*1.02,1);vo.position.set(ry[0],-.42,ry[1]);g.add(vo);
 // stromy: dál od místností, vpředu nízké, aby nic nezakryly
 const je=[],li=[];for(let i=0;i<4200&&je.length+li.length<620;i++){const x=cx+(nh()-.5)*(i%3?95:200),z=cz+(nh()-.55)*(i%3?85:180),d=mez(x,z);if(d<3.6||z>z1&&(d<6.5||Math.abs(x-cst(z))<3.5)||nh()>.62||Math.hypot((x-ry[0])/ry[2],(z-ry[1])/ry[3])<1.25)continue;const s=(.75+nh()*.75)*(z>z1?.75:1)*(1+Math.min(.8,d/80));(!ob.list||nh()<.62?je:li).push([x,vyska(x,z),z,s,nh()*6.28])}
 const M=new T.Matrix4(),Q=new T.Quaternion(),osa=new T.Vector3(0,1,0),inst=(geo,m,l,f,b)=>{if(!l.length)return;const h=new T.InstancedMesh(geo,m,l.length);l.forEach((s,i)=>{const[dy,sx,sy]=f(s,i);h.setMatrixAt(i,M.compose(new T.Vector3(s[0],s[1]+dy*s[3],s[2]),Q.setFromAxisAngle(osa,s[4]),new T.Vector3(sx*s[3],sy*s[3],sx*s[3])));if(b)h.setColorAt(i,b(s,i))});h.castShadow=false;h.frustumCulled=false;g.add(h)};
 const kz=new T.ConeGeometry(1,1,8);kz.translate(0,.5,0);const km=new T.CylinderGeometry(.09,.13,1,6);km.translate(0,.5,0);const kl_=new T.IcosahedronGeometry(1,1);
 inst(km,mt('#6a4a30'),[...je,...li],()=>[0,1,.7]);const jm=mt(ob.jeh),odst=(s,i)=>q.setHSL(0,0,.82+(i*37%19)/100).clone();for(let k=0;k<3;k++)inst(kz,jm,je,()=>[.45+k*.62,.85-k*.22,1.15],odst);if(KJ.ob==='zima')inst(kz,mt('#f2f6fa'),je,()=>[2.18,.24,.68]);
 if(ob.list){const c=ob.list.map(x=>new T.Color(x));inst(kl_,mt('#ffffff'),li,()=>[1.45,.85,.95],(s,i)=>c[i%3]);inst(kl_,mt('#ffffff'),li,()=>[1.95,.55,.6],(s,i)=>c[(i+1)%3])}
 // kameny a lucerny kolem prostranství
 const ka=[];for(let i=0;i<60;i++){const x=cx+(nh()-.5)*90,z=cz+(nh()-.5)*80;if(mez(x,z)>3.5)ka.push([x,vyska(x,z),z,.2+nh()*.45,nh()*6])}inst(kl_,mt('#9a9d9f'),ka,()=>[.1,1,.6]);
 const lu=[];for(const x of[x0-1.1,cx-7,cx+7,x1+1.1])for(const z of[z0-1.1,z1+1.1])lu.push([x,-.25,z,1,0]);for(let i=1;i<6;i++)lu.push([cst(z1+i*6)+1.7,vyska(cst(z1+i*6)+1.7,z1+i*6),z1+i*6,1,0]);inst(km,mt('#3a4148'),lu,()=>[0,.55,1.7]);
 KJ.lampa=new T.MeshBasicMaterial({color:'#fff'});inst(new T.SphereGeometry(.17,12,10),KJ.lampa,lu,()=>[1.8,1,1]);KJ.zare=new T.MeshBasicMaterial({map:tex(128,128,c=>{const r=c.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,205,120,.9)');r.addColorStop(.4,'rgba(255,185,90,.32)');r.addColorStop(1,'rgba(255,170,70,0)');c.fillStyle=r;c.fillRect(0,0,128,128)}),transparent:true,depthWrite:false,blending:T.AdditiveBlending});const kr_=new T.PlaneGeometry(6.4,6.4);kr_.rotateX(-Math.PI/2);inst(kr_,KJ.zare,lu,()=>[.12,1,1]);
 // obloha, hvězdy, slunce nebo měsíc, mraky u obzoru
 const nb_=new T.SphereGeometry(185,32,24);nb_.setAttribute('color',new T.BufferAttribute(new Float32Array(nb_.attributes.position.count*3),3));KJ.nebe=new T.Mesh(nb_,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}));KJ.nebe.renderOrder=-3;KJ.obl=new T.Group();KJ.obl.add(KJ.nebe);g.add(KJ.obl);
 const hv=[];for(let i=0;i<700;i++){const u=nh()*6.283,v=nh()*.98+.01,r=Math.sqrt(1-v*v);hv.push(Math.cos(u)*r*180,v*180,Math.sin(u)*r*180)}const hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute(hv,3));KJ.hvezdy=new T.Points(hg,new T.PointsMaterial({color:0xffffff,size:1.9,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false,toneMapped:false}));KJ.hvezdy.renderOrder=-2;KJ.obl.add(KJ.hvezdy);
 KJ.kotouc=new T.Mesh(new T.CircleGeometry(6,40),new T.MeshBasicMaterial({color:'#fff',fog:false,depthWrite:false,toneMapped:false,transparent:true}));KJ.kotouc.renderOrder=-1;KJ.obl.add(KJ.kotouc);
 KJ.mraky=new T.Group();KJ.mrakM=new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.85,fog:false,toneMapped:false,depthWrite:false});for(let i=0;i<11;i++){const u=i/11*6.283+nh()*.4,m=new T.Group();for(let k=0;k<5;k++){const b=new T.Mesh(kl_,KJ.mrakM);b.position.set((k-2)*4.2,Math.sin(k*2)*1.1,0);b.scale.set(4.6,1.6+nh()*1.2,2.4);m.add(b)}m.position.set(Math.cos(u)*150,26+nh()*30,Math.sin(u)*150);m.lookAt(0,m.position.y,0);KJ.mraky.add(m)}KJ.obl.add(KJ.mraky)}
const sl0=sl.position.clone(),hemi=S.children.find(x=>x.isHemisphereLight),K0=K.far;
function krajina(){
  const ted=new Date();
  const kj=$('kj');
  kj.setAttribute('aria-pressed',KJ.zap);
  kj.textContent=KJ.zap?'Skrýt krajinu':'Ukázat krajinu';
  o.classList.toggle('krajina',KJ.zap);
  if(!KJ.zap){
    if(KJ.g)KJ.g.visible=false;
    S.fog=null;
    K.far=K0;
    K.updateProjectionMatrix();
    sl.color.set(0xfff0d8);
    sl.intensity=2.9;
    sl.position.copy(sl0);
    hemi.intensity=1.7;
    return
  }
  KJ.ob=obdobi(ted.getMonth());
  const klic=JSON.stringify([rozm,KJ.ob]);
  if(klic!==KJ.podle){
    KJ.podle=klic;
    postavKrajinu()
  }
  KJ.g.visible=true;
  K.far=420;
  K.updateProjectionMatrix();
  const s=slunce(ted),[,ho,ob_,ze,sv_,si,ok,noc]=barvyDoby(s);
  sl.color.set(sv_);
  sl.intensity=si;
  hemi.intensity=ok;
  sl.position.set(sl0.x+s.u*-22-8,sl0.y-Math.abs(s.u)*6,sl0.z);
  const z=new T.Color(ze);
  for(const[m,b]of KJ.barvi)m.color.copy(b).multiply(z);
  const h=new T.Color(ho),d=new T.Color(ob_),c=new T.Color(),a=KJ.nebe.geometry.attributes;
  for(let i=0;i<a.position.count;i++){
    const y=Math.max(0,a.position.getY(i)/185);
    c.copy(d).lerp(h,Math.min(1,Math.pow(y*1.7,.62)));
    a.color.setXYZ(i,c.r,c.g,c.b)
  }
  a.color.needsUpdate=true;
  S.fog=new T.Fog(d,90,230);
  KJ.voda.color.copy(d).lerp(h,.45);
  KJ.hvezdy.material.opacity=Math.max(0,noc-.3)/.7;
  KJ.hvezdy.visible=noc>.32;
  KJ.lampa.color.set(noc>.2?'#ffd98a':'#eef1f3');
  KJ.zare.opacity=noc*.85;
  KJ.zare.visible=noc>.1;
  KJ.mrakM.color.copy(d).lerp(new T.Color('#fff'),.55*(1-noc));
  KJ.mrakM.opacity=.85-noc*.45;
  const e=noc>.6?.42:Math.max(.05,s.vyska/57.3),u=noc>.6?-.9:-Math.PI/2+s.u*-1.25;
  KJ.kotouc.position.set(Math.cos(u)*172*Math.cos(e),Math.sin(e)*172,Math.sin(u)*172*Math.cos(e));
  KJ.kotouc.lookAt(0,0,0);
  KJ.kotouc.material.color.set(noc>.6?'#f3f0dc':s.vyska<6?'#ffd9a0':'#fff8e0');
  KJ.kotouc.scale.setScalar(noc>.6?.75:1)
}
function krokKrajiny(t){
  if(!KJ.zap||!KJ.g)return;
  const d=K.position.distanceTo(ov.target);
  if(S.fog){
    S.fog.near=d+45;
    S.fog.far=d+170
  }
  KJ.obl.position.set(K.position.x,0,K.position.z);
  if(!klid)KJ.mraky.rotation.y=t*.0016
}
$('kj').onclick=()=>{
  KJ.zap=!KJ.zap;
  LS.set('krajina',KJ.zap);
  krajina()
};
setInterval(krajina,60000);
postav();
new ResizeObserver(velikost).observe(o);
setInterval(()=>{
  ag.forEach(q=>q.t&&q.t++);
  napis();
  const e=document.getElementById('dt');
  if(e&&akt)e.textContent=cas(akt.t)
},1000);
const poz=(e,v,ky)=>{
  const p=v.clone().project(K),x=(p.x+1)/2*o.clientWidth,y=(1-p.y)/2*o.clientHeight;
  e.style.transform=`translate(${x}px,${y}px) translate(-50%,${ky})`;
  return[x,y]
};
// ---------- vykreslovací smyčka ----------
let posledniS=0;
R.setAnimationLoop(ms=>{
  const kr_=let_||performance.now()-tah<400||paprsky.length||obalky.length?0:document.hasFocus()?30:80;
  if(document.hidden||ms-posledniS<kr_)return;
  posledniS=ms;
  const t=ms/1000;
  if(let_){
    const k=Math.min(1,(performance.now()-let_.t)/750),e=k*k*(3-2*k);
    if(!let_.s0){
      const a=let_.s0=new T.Spherical().setFromVector3(let_.p0.clone().sub(let_.c0)),
        b=let_.s1=new T.Spherical().setFromVector3(let_.p1.clone().sub(let_.c1));
      while(b.theta-a.theta>Math.PI)b.theta-=2*Math.PI;
      while(b.theta-a.theta<-Math.PI)b.theta+=2*Math.PI
    }
    ov.target.lerpVectors(let_.c0,let_.c1,e);
    K.position.setFromSphericalCoords(let_.s0.radius+(let_.s1.radius-let_.s0.radius)*e,
      let_.s0.phi+(let_.s1.phi-let_.s0.phi)*e,let_.s0.theta+(let_.s1.theta-let_.s0.theta)*e).add(ov.target);
    if(k===1)let_=null
  }
  ov.update();
  for(const[m,k,x,z]of steny)m.visible=k==='z-'?K.position.z>z:k==='z+'?K.position.z<z:k==='x-'?K.position.x>x:K.position.x<x;
  if(!klid){
    for(const q of ag){
      const u=q.g.userData,f=t+u.f;
      u.t.position.y=u.y+Math.sin(f*1.8)*.006;
      if(q.p==='pise'){
        u.ruce.forEach(([r,l],i)=>l.rotation.x=-.75+(q.s==='pr'?Math.sin(f*11+i*2.2)*.055:0));
        u.hl.rotation.set(.16+Math.sin(f*.9)*.05,Math.sin(f*.5)*.16,0)
      }
  else if(q.p==='stoj'){
        u.ruce[0][0].rotation.z=2.7+Math.sin(f*4.5)*.24;
        u.hl.rotation.y=Math.sin(f*.7)*.15
      }
  else if(q.p==='fotbal'){
        u.ruce.forEach(([r,l],i)=>l.rotation.x=-.45+Math.sin(f*6+i*2)*.18);
        u.hl.rotation.x=.35;
        u.t.rotation.z=Math.sin(f*2)*.05
      }
  else if(q.p==='chodi'){
        const k=(t*.055)%1,z=k<.5?k*2:2-k*2,c=Math.sin(f*7);
        q.g.position.set(5.3-z*3.5,0,-1.25-z*.05);
        q.g.rotation.y=k<.5?-1.57:1.57;
        u.nohy.forEach(([n,j],i)=>{
          n.rotation.x=(i?1:-1)*c*.5;
          j.rotation.x=Math.max(0,(i?-1:1)*c)*.7
        });
        u.ruce[0][0].rotation.x=c*.45
      }
  else if(q.p==='povida'){
        u.ruce.forEach(([r,l],i)=>{
          r.rotation.x=-.25+Math.sin(f*1.7+i*2)*.22;
          l.rotation.x=-.8+Math.sin(f*2.3+i)*.35
        });
        u.hl.rotation.set(Math.sin(f*1.4)*.08,Math.sin(f*.6)*.2,0)
      }
  else{
        u.hl.rotation.set((q.karty||q.kniha?.28:0)+Math.sin(f*.6)*.05,Math.sin(f*.4)*(q.karty||q.kniha?.18:.4),0);
        if(q.karty){
          const k=((t*.22)%1)*4,i=q.kar;
          u.ruce[0][1].rotation.x=-.7-(Math.floor(k)===i?Math.sin((k%1)*Math.PI)*.75:0)
        }
      }
    }
    karty.forEach(([c,i,x,z])=>{
      const k=((t*.22)%1)*4,a=i*Math.PI/2+Math.PI/4,e=Math.min(1,Math.max(0,(k-i)*1.6)),R=.6*(1-e)+.1;
      c.position.set(x+Math.sin(a)*R,.79+Math.sin(e*Math.PI)*.14+i*.004,z+Math.cos(a)*R);
      c.rotation.y=a+e*1.4
    });
    tyce.forEach(([b,i])=>{
      if(i<0)b.position.set(Math.sin(t*2.3)*.55,.965,Math.sin(t*3.7)*.27);else{
        b.rotation.z=Math.sin(t*5+i*1.7)*.8;
        b.position.z=Math.sin(t*2+i)*.06
      }
    });
    for(let i=obalky.length;i--;){
      const e=obalky[i],k=Math.min(1,(performance.now()-e.t)/2600),h=k*k*(3-2*k);
      e.m.position.lerpVectors(e.a,e.b,h);
      e.m.position.y+=Math.sin(h*Math.PI)*2.6;
      e.m.rotation.set(-.35,.2+Math.sin(t*5)*.25,Math.sin(t*7)*.12);
      e.m.scale.setScalar(1.5*Math.min(1,k*8,(1-k)*8+.05));
      if(k===1){
        S.remove(e.m);
        e.m.traverse(x=>x.isMesh&&x.geometry.dispose());
        obalky.splice(i,1)
      }
    }
    diody.forEach(([l,f])=>l.visible=Math.sin(t*3.1+f*5)>-.55);
    for(const p of SV.children)if(p.userData.roste){
      const k=Math.min(1,(performance.now()-p.userData.roste)/650);
      p.scale.setScalar(.01+.99*(1-(1-k)**3));
      if(k===1)delete p.userData.roste
    }
    plamen.forEach((p,i)=>p.isLight?p.intensity=4.4+Math.sin(t*9+i)*.8+Math.sin(t*23)*.4:p.scale.set(1+Math.sin(t*8+i)*.08,1+Math.sin(t*11+i*2)*.17,1))
  }
  krokRustu();
  krokKrajiny(t);
  krokPaprsku();
  krokKrabic();
  krokTv();
  krokObl(t);
  krokZnaku(t);
  for(const q of ag){
    q.g.userData.kr.scale.setScalar(q===akt?1.25:1);
    q.g.getWorldPosition(q.v);
    q.v.y=['stoj'].includes(q.p)?2.1:['chodi','fotbal','povida'].includes(q.p)?1.88:1.62;
    [q.sx,q.sy]=poz(q.b,q.v,'-100%');
    q.b.style.display=!zam||zam===q.mn?'':'none';
    q.w||=q.b.offsetWidth;
    q.vh||=q.b.offsetHeight
  }
  const dal=!zam&&K.position.distanceTo(ov.target)>30;
  if(o.classList.contains('cel')!==dal){
    o.classList.toggle('cel',dal);
    ag.forEach(q=>q.w=q.vh=0)
  }
  const vid=ag.filter(q=>!zam||zam===q.mn).sort((a,b)=>b.sy-a.sy),
    hot=zam?[]:mi.map(([e])=>({x:e._x,y:e._y+e._h/2,w:e._w,h:e._h})).filter(h=>h.w);
  for(const q of vid){
    let y=q.sy;
    for(let k=0,z=1;z&&k<8;k++){
      z=0;
      for(const h of hot)if(Math.abs(q.sx-h.x)<(q.w+h.w)/2+3&&y>h.y-h.h-3&&y-q.vh<h.y+3){
        y=h.y-h.h-4;
        z=1
      }
    }
    hot.push({x:q.sx,y,w:q.w,h:q.vh});
    if(y!==q.sy)q.b.style.transform=`translate(${q.sx}px,${y}px) translate(-50%,-100%)`
  }
  for(const[e,v,n]of mi){
    const b=mis[n]?.b;
    if(b){
      const cx=(b[0]+b[1])/2,cz=b[2]+2.1;
      let nx=9;
      for(const[x,z]of[[b[0]+.1,cz],[b[1]-.1,cz],[cx,b[2]+.2],[cx,b[3]-1.2]]){
        vkr.set(x,2.95,z).project(K);
        if(vkr.x<nx){
          nx=vkr.x;
          v.set(x,2.95,z)
        }
      }
    }
    [e._x,e._y]=poz(e,v,'-50%');
    e.style.display=zam?'none':'';
    e._w||=e.offsetWidth;
    e._h||=e.offsetHeight
  }
  bub.style.display=!zam||zam==='Klubovna'?'':'none';
  umisti();
  krokLv();
  if(!$('sz').classList.contains('o'))R.render(S,K)
});
let hi=0,hq=null;
function hlaska(){
  bub.style.opacity=0;
  setTimeout(()=>{
    const[typ,x]=HLASKY[hi++%HLASKY.length],kdo_=ag.filter(q=>q.s==='vo'&&(typ==='karty'?q.karty:q.p===typ&&!q.karty));
    hq=kdo_[Math.floor(Math.random()*kdo_.length)];
    if(hq){
      bub.textContent=x;
      bub.style.opacity=1
    }
  },380)
}
hlaska();
setInterval(hlaska,3600);
(function b(){
  if(hq?.sx)bub.style.transform=`translate(${hq.sx+14}px,${hq.sy-72}px)`;
  requestAnimationFrame(b)
})();
// ---------- obnova: stránka si řekne o sběr a pak načte hotový soubor ----------
function skript(f,hotovo){
  const e=document.createElement('script');
  e.src=`${f}?${Date.now()}`;
  e.onload=()=>{
    e.remove();
    hotovo&&hotovo()
  };
  e.onerror=()=>e.remove();
  document.head.append(e)
}
const nactiData=()=>skript('plocha-data.js',()=>{
  if(window.PLOCHA_DATA&&window.PLOCHA_DATA.cas!==D?.cas)prijmi(window.PLOCHA_DATA)
});
const posliApi=(co,d={})=>fetch('/api/'+co,{method:'POST',body:JSON.stringify(d)}).then(r=>r.ok,()=>false);
let bezi_=false;
async function sbirej(){
  if(document.hidden||bezi_)return;
  bezi_=true;
  await posliApi('sber');
  bezi_=false;
  nactiData()
}
nactiData();
sbirej();
let kolo=0;
setInterval(()=>{
  if(document.hasFocus()||++kolo%3===0)sbirej()
},4000);
addEventListener('focus',sbirej);
document.addEventListener('visibilitychange',sbirej);
zvuk=LS.get('zvuk',true);
$('kq').onclick=()=>zasuvka(false);
$('mm').onclick=()=>seznam(true,'vse');
})();
