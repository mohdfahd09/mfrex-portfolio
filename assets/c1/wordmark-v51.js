/* The plinth letters of the C1 Keystone animation in the approved V5.1 geometry (same paths as the header SVG, 476.95 x 100).
   It replaces the older letter meshes, their blueprint edges and their picture in plate S7 before the engine starts. The monument itself is not touched. */
window.C1WordmarkV51=async function(){
  const arc=(x,y,r,a,b,n)=>Array.from({length:n+1},(_,i)=>{const q=(a+(b-a)*i/n)*Math.PI/180;return[x+r*Math.cos(q),y+r*Math.sin(q)]}),
   box=(x,y,X,Y)=>[[x,y],[X,y],[X,Y],[x,Y]], K=.24, Z0=17, Z1=20.6, w=p=>[(p[0]-238.475)*K,-13.5-p[1]*K];
  const G={
   wM:[{o:[[0,0],[24,0],[50,22],[76,0],[100,0],[100,100],[76,100],[76,28],[50,50],[24,28],[24,100],[0,100]]},{o:[[33,47.4],[50,61.79],[67,47.4],[67,100],[33,100]],blue:1}],
   wF:[{o:[[116,0],[185,0],[185,19],[137,19],[137,41],[176,41],[176,60],[137,60],[137,100],[116,100]]}],
   wR:[{o:[[197,0],...arc(251,31,31,-90,79.42,16),[283,100],[257.5,100],[231.55,62],[218,62],[218,100],[197,100]],h:[[218,19],...arc(249,31,12,-90,90,12),[218,43]]}],
   wE1:[{o:box(297,0,367,21.15)}],wE2:[{o:box(297,39.42,367,60.58),blue:1}],wE3:[{o:box(297,78.85,367,100)}],
   wX:[{o:[[378,0],[407.54,0],[427.47,18.33],[447.4,0],[476.95,0],[427.47,45.5]]},{o:[[378,100],[427.47,54.5],[476.95,100],[447.4,100],[427.47,81.67],[407.54,100]]}]};
  const cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]), area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0);
  /* ear clipping; the counter of the R is joined to its outline by one bridge */
  const ears=p=>{p=p.slice();const T=[];let g=0;while(p.length>3&&g++<999){for(let i=0;i<p.length;i++){const n=p.length,a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n];if(cr(a,b,c)<=1e-9)continue;
    if(p.some(q=>q!==a&&q!==b&&q!==c&&!(q[0]===a[0]&&q[1]===a[1])&&!(q[0]===c[0]&&q[1]===c[1])&&cr(a,b,q)>=0&&cr(b,c,q)>=0&&cr(c,a,q)>=0))continue;T.push(a,b,c);p.splice(i,1);break}}return T.concat(p)};
  const b64=v=>{const u=new Uint8Array(Int16Array.from(v,x=>Math.round(x*100)).buffer);let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s)};
  const parts=[];
  for(const k in G){const F=[],S=[],E=[];
   for(const g of G[k]){const o=area(g.o)>0?g.o:g.o.slice().reverse(),h=g.h&&(area(g.h)<0?g.h:g.h.slice().reverse()),loops=h?[o,h]:[o];
    const flat=h?[...o.slice(o.length-1),...o.slice(0,1),h[h.findIndex(q=>q[0]===218&&q[1]===19)],...(()=>{const i=h.findIndex(q=>q[0]===218&&q[1]===19);return[...h.slice(i+1),...h.slice(0,i+1)]})(),...o.slice(0,1).map(q=>[q[0],q[1]]),...o.slice(1,-1)]:o;
    for(const q of ears(flat)){const a=w(q);F.push(a[0],a[1],Z1)}
    for(const l of loops)l.forEach((q,i)=>{const a=w(q),b=w(l[(i+1)%l.length]),A=[a[0],a[1],Z1],B=[b[0],b[1],Z1],C=[b[0],b[1],Z0],D=[a[0],a[1],Z0];S.push(...A,...B,...C,...A,...C,...D);E.push(...A,...B,...D,...C);
      const z=l[(i+l.length-1)%l.length],y=l[(i+1)%l.length],u=Math.atan2(q[1]-z[1],q[0]-z[0])-Math.atan2(y[1]-q[1],y[0]-q[0]);if(Math.abs(Math.sin(u))>.3)E.push(...A,...D)});
    parts.push({loops,blue:g.blue})}
   C1_PROXY[k]=[F.length/9,(F.length+S.length)/9,b64([...F,...S])];C1_EDGES[k]=E}
  /* ---- picture: blank plinth from plate W0, then the letters with the same light as the release ---- */
  const im=async k=>{const i=new Image();i.src=C1_PLATES[k];await i.decode();return i},[s7,w0]=await Promise.all([im('S7'),im('W0')]);
  const cv=(a,b)=>{const c=document.createElement('canvas');c.width=a;c.height=b;return c},c=cv(1360,1430),x=c.getContext('2d'),m=cv(1360,1430),y=m.getContext('2d'),P=(q,z)=>{const a=w(q),p=C1project([a[0],a[1],z]);return[p[0]-760,p[1]-190]};
  x.drawImage(s7,0,0,1360,1430);
  const kb=w0.width/4320;y.filter='blur(9px)';y.beginPath();[[40,1088],[1185,1152],[1185,1450],[40,1450]].forEach(q=>y.lineTo(...q));y.fill();y.filter='none';y.globalCompositeOperation='source-in';y.drawImage(w0,1480*kb,640*kb,1360*kb,1430*kb,0,0,1360,1430);x.drawImage(m,0,0);
  const path=(g,L,z)=>{for(const l of L){l.forEach((q,i)=>i?g.lineTo(...P(q,z)):g.moveTo(...P(q,z)));g.closePath()}},mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),rgb=a=>`rgb(${a.map(Math.round)})`;
  x.save();x.filter='blur(7px)';x.translate(9,5);x.fillStyle='rgba(3,6,16,.62)';for(const p of parts){x.beginPath();path(x,p.loops,Z0);x.fill('evenodd')}x.restore();
  /* sides: top faces catch the key light, right faces fall into shade */
  for(const p of parts)for(const l of p.loops)l.forEach((q,i)=>{const r=l[(i+1)%l.length],dx=r[0]-q[0],dy=r[1]-q[1],n=Math.hypot(dx,dy),nx=dy/n,ny=dx/n;if(.404*nx+.101*ny<=0)return;
    const t=Math.max(0,ny)**4,col=p.blue?mixc([6,18,66],[70,120,250],t):mixc(mixc([10,12,18],[74,75,78],Math.max(0,ny)),[188,188,186],t);x.beginPath();[P(q,Z1),P(r,Z1),P(r,Z0),P(q,Z0)].forEach(a=>x.lineTo(...a));x.closePath();x.fillStyle=x.strokeStyle=rgb(col);x.lineWidth=.6;x.fill();x.stroke()});
  /* faces: brushed platinum and Electric Blue */
  const gr=x.createLinearGradient(80,0,1140,0);[[0,'#cdcdca'],[.35,'#c2c2c0'],[.62,'#a5a5a4'],[1,'#8e8e8e']].forEach(s=>gr.addColorStop(...s));const bl=x.createLinearGradient(80,0,1140,0);[[0,'#2c66ee'],[.7,'#2456d8'],[1,'#1f4cc6']].forEach(s=>bl.addColorStop(...s));
  let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
  for(const p of parts){x.save();x.beginPath();path(x,p.loops,Z1);x.fillStyle=p.blue?bl:gr;x.fill('evenodd');x.clip('evenodd');
    x.transform(1,.0745,0,1,0,0);for(let i=0;i<1500;i++){const v=rnd()>.5?255:0;x.fillStyle=`rgba(${v},${v},${v},${(p.blue?.02:.045)*rnd()})`;x.fillRect(rnd()*1360-150,980+rnd()*420,60+rnd()*340,.7+rnd()*.9)}x.restore();
    /* fine bevel: light on upper edges, dark on lower ones */
    for(const l of p.loops)l.forEach((q,i)=>{const r=l[(i+1)%l.length],dx=r[0]-q[0],dy=r[1]-q[1],ny=dx/Math.hypot(dx,dy);x.beginPath();x.moveTo(...P(q,Z1));x.lineTo(...P(r,Z1));x.lineWidth=1.3;x.strokeStyle=ny>.3?(p.blue?'rgba(150,190,255,.75)':'rgba(255,255,255,.8)'):'rgba(12,14,20,.55)';x.stroke()})}
  C1_PLATES.S7=c.toDataURL('image/webp',.94);
  return[-31.3,-11.4,12.4,32.2].map(v=>C1project([v,-25,17])[0])}; /* where the light changes from one letter to the next */
