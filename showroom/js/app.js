/* MFREX Robotic Unveiling: modes, camera, input and interface.
   One state object S decides everything. mode 'story' plays the film, 'tour' visits the exhibits, 'explore' belongs to the visitor. */
(function(){'use strict';
const $=i=>document.getElementById(i),q=new URLSearchParams(location.search),{V,M,Stage}=RU,{END,CH,PED,SHOT,cl}=Stage,D=Math.PI/180,TAU=2*Math.PI;
const cv=$('view'),box=$('stage'),ICON=n=>`<svg><use href="#i-${n}"/></svg>`;
/* EN/BM: the choice is shared with the website through the same storage key. Fixed text carries data-en/data-bm in the page;
   text set from here is written in English and looked up in BM. */
const BM={'Loading showroom':'Memuatkan bilik pameran','Robots assemble the C1 Keystone':'Robot memasang C1 Keystone','The showroom is revealed':'Bilik pameran diperlihatkan','spacNeX vessel is placed':'Kapal spacNeX diletakkan','dekuNeX scheduling exhibit is placed':'Pameran penjadualan dekuNeX diletakkan','recNeX logistics exhibit is placed':'Pameran logistik recNeX diletakkan','Exhibits illuminate and activate':'Pameran menyala dan diaktifkan','Robots retract and the HQ entrance opens':'Robot berundur dan pintu masuk HQ dibuka',
 'Concept':'Konsep','In Development':'Dalam Pembangunan','Concept, not yet available':'Konsep, belum tersedia','Interactive Cargo & Spatial Planning':'Perancangan Interaktif Kargo & Ruang','Resource Booking & Scheduling':'Tempahan & Penjadualan Sumber','Logistics Intelligence & Analytics':'Kepintaran & Analitik Logistik','Cargo layout and spatial visualization.':'Susun atur kargo dan visualisasi spatial.','Simplifying berth and material handling equipment (MHE) booking arrangements through digital coordination.':'Memudahkan urusan tempahan dermaga dan peralatan pengendalian bahan (MHE) melalui penyelarasan digital.',
 'Open in Playground':'Buka di Playground','View dekuNeX page':'Lihat halaman dekuNeX','View in Products':'Lihat di Produk','Choose where to go next':'Pilih destinasi seterusnya','About':'Tentang','Technology':'Teknologi','Products':'Produk','Innovation':'Inovasi','Connect':'Hubungi','Concept preview. No live services or operational data.':'Pratonton konsep. Tiada perkhidmatan aktif atau data operasi.',
 'Pause':'Jeda','Play':'Main','Play exhibit tour':'Main jelajah pameran','Turntable on':'Putaran hidup','Turntable off':'Putaran mati','Exhibit tour':'Jelajah pameran','Choose an exhibit or look around':'Pilih pameran atau lihat sekeliling','Chapter':'Bab','Welcome':'Selamat Datang',
 'The 3D showroom cannot run here':'Bilik pameran 3D tidak dapat dijalankan di sini','This browser or device does not provide WebGL2. The products are listed below.':'Pelayar atau peranti ini tidak menyediakan WebGL2. Produk disenaraikan di bawah.','The 3D showroom could not start':'Bilik pameran 3D tidak dapat dimulakan','Something went wrong while loading the scene. Reload to try again.':'Berlaku masalah semasa memuatkan babak. Muat semula untuk mencuba lagi.','The 3D view stopped':'Paparan 3D terhenti','The graphics device was reset. Reload to continue.':'Peranti grafik telah ditetapkan semula. Muat semula untuk teruskan.'};
let lang='en',down=null;try{if(localStorage.getItem('mfrex-lang')==='bm')lang='bm'}catch{/* storage blocked: English */}
const T=s=>lang==='bm'&&BM[s]||s;
const NAMES=['spacnex','dekunex','recnex'],INFO={
 spacnex:{t:'spacNeX',s:'Concept',u:'Interactive Cargo & Spatial Planning',p:'Cargo layout and spatial visualization.',d:[['spatial','Open in Playground']]},
 dekunex:{t:'dekuNeX',s:'In Development',u:'Resource Booking & Scheduling',p:'Simplifying berth and material handling equipment (MHE) booking arrangements through digital coordination.',d:[['dekunex','View dekuNeX page']]},
 recnex:{t:'recNeX',s:'Concept, not yet available',u:'Logistics Intelligence & Analytics',p:'',d:[['products','View in Products']]},
 hq:{t:'MFREX HQ',s:'',u:'Choose where to go next',p:'',d:[['about','About'],['technology','Technology'],['products','Products'],['innovation','Innovation'],['playground','Playground'],['connect','Connect']]}};
const TOUR=[...NAMES,'hq',null],STILL=[7.3,19.5,24.7,28.6,36.3,40.6,END];
const S={mode:'story',t:0,play:false,focus:null,tour:-1,wait:0,rm:matchMedia('(prefers-reduced-motion:reduce)').matches,ready:false,spin:true,az:0,el:0,d:11,taz:0,tel:0,td:11,tv:[0,0,0],hover:-1,step:0,dirty:true,clock:0};
let hq=false,eng,stg,cam=null,vel=new Array(11).fill(0),move=null,scale=1,queue=null,busy=0;
const stat=RU.stat={load:0,n:0,ms:[],gpu:'',res:''};

/* ---------------------------------------------------------------- camera */
const vec=s=>[...s.v,s.syM||0];
const orbit=()=>{const a=S.az,e=S.el,r=S.d,p=[r*Math.sin(a)*Math.cos(e),3+r*Math.sin(e),-11+r*Math.cos(a)*Math.cos(e)];return[...p,0,3,-11,.45,0,-.04,4.6*S.d/11,0]};
/* cubic move that starts with the present speed, so an interrupted move never jerks */
function go(to,T,bend){move={a:cam.slice(),v:vel.map(x=>x*T),b:to,T,s:0,bend};if(S.rm){cam=to.slice();vel.fill(0);move=null}}
function stepCam(dt){if(S.mode==='story'){const c=vec(stg.cam(S.t));if(cam&&dt>0)vel=c.map((x,i)=>(x-cam[i])/dt);cam=c;return}
 const target=S.focus?vec(SHOT[S.focus]):orbit();
 if(!move){if(cam&&dt>0)vel=target.map((x,i)=>cl((x-cam[i])/dt,-6,6));cam=target;return}
 const m=move,p0=cam;m.s=Math.min(1,m.s+dt/m.T);const s=m.s,s2=s*s,s3=s2*s,h1=2*s3-3*s2+1,h2=s3-2*s2+s,h3=3*s2-2*s3;cam=m.a.map((a,i)=>a*h1+m.v[i]*h2+target[i]*h3);
 if(m.bend){const k=m.bend.out?6.75*s2*(1-s):6.75*s*(1-s)*(1-s);for(let i=0;i<3;i++)cam[i]+=m.bend.o[i]*k}
 if(dt>0)vel=cam.map((x,i)=>(x-p0[i])/dt);if(s>=1)move=null}

/* ---------------------------------------------------------------- actions */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/* short fade for jumps in time; also the only transition used with Reduced Motion */
async function cut(fn){const k=++busy;$('veil').classList.remove('off');await wait(290);if(k!==busy)return;fn();S.dirty=true;ui();draw(0);await wait(40);if(k===busy)$('veil').classList.add('off')}
function settle(){S.t=END;S.play=false;S.az=S.el=S.taz=S.tel=0;S.d=S.td=11}
function toEnd(){settle();S.mode='explore';S.focus=null;S.tour=-1;cam=orbit();vel.fill(0);move=null}
function focus(n,tour){if(!S.ready){queue=()=>focus(n);return}
 const run=()=>{const old=S.focus;if(S.mode==='story'){settle();cam=orbit();vel.fill(0)}S.mode=tour?'tour':'explore';if(!tour)S.tour=-1;S.focus=n;S.play=!!tour;S.spin=!S.rm;S.az=S.el=S.taz=S.tel=0;S.d=S.td=11;
  const hq=n==='hq',from=old==='hq';go(n?vec(SHOT[n]):orbit(),hq||from?4.6:2.6,hq?{o:cam[0]>2?[-2.3,.5,1.2]:[0,.35,0]}:from?{o:n==='recnex'?[-2.3,.5,1.2]:[0,.35,0],out:1}:null);panel(n,!tour);S.dirty=true;ui()};
 if(S.focus===n&&S.mode!=='story'){S.mode=tour?'tour':'explore';ui();return}
 if(S.rm||S.mode==='story')cut(run);else run()}
function manual(){if(S.mode==='story')cut(toEnd);else{const h=S.focus;S.tour=-1;S.mode='explore';S.play=false;if(h)focus(null);else ui()}}
function auto(){if(!S.ready)return;if(S.mode==='story'){S.play=true;S.step=0;ui()}else if(S.mode==='tour'){S.play=true;ui()}else{S.mode='tour';S.tour=-1;next()}}
function next(){S.tour++;S.wait=S.rm?5:9.5;if(S.tour>=TOUR.length-1){S.tour=-1;focus(null);return}focus(TOUR[S.tour],true)}
function chapter(t,play=true){cut(()=>{S.mode='story';S.focus=null;S.tour=-1;S.t=t;S.play=play;S.step=0;S.clock=t;move=null;cam=null;stg.live.tt.fill(0);stg.live.raise.fill(0);stg.live.door=null;panel(null)})}
const replay=()=>{if(S.ready)chapter(S.rm?STILL[0]:0)},skip=()=>{if(S.ready&&S.mode==='story')cut(toEnd)};
function toggle(){if(S.mode==='explore')auto();else{S.play=!S.play;ui()}}
/* the view is kept in this page's address, so Back returns to the same exhibit or room, not to the intro */
const place=id=>{if(S.focus)try{history.replaceState(null,'','?view='+S.focus)}catch{/* address cannot change: Back starts at the intro */}const u='../index.html#'+id;goHome(u)};
/* Showroom to Home: the room eases down to navy and Home lifts the cover once it is ready. Reduced Motion goes straight there. */
let leaving=null;
function goHome(url){
  if(leaving)return;
  if(S.rm){location.href=url;return}
  leaving=document.createElement('div');leaving.setAttribute('aria-hidden','true');
  leaving.style.cssText='position:fixed;inset:0;z-index:9999;background:#0B1628';
  document.body.append(leaving);
  let gone=false;const go=()=>{if(gone)return;gone=true;try{sessionStorage.setItem('mfrex-arrive',Date.now())}catch{/* no storage: Home simply opens */}location.href=url};
  leaving.animate([{opacity:0},{opacity:1}],{duration:700,easing:'cubic-bezier(.45,0,.55,1)',fill:'forwards'}).finished.then(go,go);setTimeout(go,1000);
}
/* a page restored by Back must not come back covered */
addEventListener('pageshow',e=>{if(e.persisted&&leaving){leaving.remove();leaving=null}});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="../index.html#"]');if(!a||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();goHome(a.getAttribute('href'))});

/* ---------------------------------------------------------------- interface */
function panel(n,grab){const p=$('panel');if(!n){p.hidden=true;return}galnav();const i=INFO[n];p.hidden=true;p.dataset.n=n;$('pHome').hidden=n!=='hq';void p.offsetWidth;for(const[k,v]of[['pStatus',i.s],['pTitle',i.t],['pSub',i.u],['pText',i.p]]){$(k).textContent=T(v);$(k).hidden=!v}
 $('pTurn').hidden=n==='hq';$('pDest').replaceChildren(...i.d.map(([a,b],k)=>{const e=document.createElement('button');e.type='button';e.textContent=T(b);if(!k&&n!=='hq')e.className='main';e.onclick=()=>place(a);return e}));
 $('pNote').textContent=n==='hq'?'':T('Concept preview. No live services or operational data.');$('pNote').hidden=n==='hq';p.scrollTop=0;p.hidden=false;if(grab)$(document.body.classList.contains('galnav')?'hqBack':'pTitle').focus({preventScroll:true})}
const cur=()=>{let i=0;while(i<CH.length-1&&S.t>=CH[i+1][0]-.01)i++;return i};
let last='';
function ui(){const st=S.mode==='story',done=!st;document.body.dataset.state=S.ready?S.mode:'loading';document.documentElement.classList.toggle('still',S.rm);
 $('mAuto').setAttribute('aria-pressed',S.mode!=='explore');$('mMan').setAttribute('aria-pressed',S.mode==='explore');$('skip').disabled=!S.ready||!st;$('replay').disabled=!S.ready;$('rm').setAttribute('aria-checked',S.rm);$('pp').disabled=!S.ready;
 const run=S.play&&!(S.mode==='explore');$('pp').innerHTML=ICON(run?'pause':'play');$('pp').setAttribute('aria-label',T(run?'Pause':S.mode==='explore'?'Play exhibit tour':'Play'));
 $('tP').setAttribute('aria-pressed',S.spin);$('tP').textContent=T(S.spin?'Turntable on':'Turntable off');$('tP').disabled=S.rm;
 const txt=!S.ready?T('Loading showroom'):st?T(CH[cur()][1]):S.focus?(S.mode==='tour'?T('Exhibit tour')+': ':'')+INFO[S.focus].t:T(S.mode==='tour'?'Exhibit tour':'Choose an exhibit or look around');if(txt!==last){$('chap').textContent=txt;last=txt}
 $('intro').classList.toggle('on',S.ready&&done&&!S.focus);S.dirty=true}
CH.forEach((c,i)=>{const l=document.createElement('li'),b=document.createElement('button');b.type='button';b.onclick=()=>S.ready&&chapter(S.rm?STILL[i]:c[0]);l.append(b);$('rail').append(l)});
const car=document.createElement('li');car.className='car';car.setAttribute('aria-hidden','true');$('rail').append(car);
function rail(){const i=cur(),a=CH[i][0],b=i<CH.length-1?CH[i+1][0]:END,p=(i+cl((S.t-a)/(b-a)))/CH.length;$('rail').style.setProperty('--p',S.mode==='story'?p.toFixed(4):1)}
const nav=$('nav'),mb=document.querySelector('.menu'),pb=$('prodBtn');
const shut=()=>{nav.classList.remove('open');mb.setAttribute('aria-expanded',false);$('prod').hidden=true;pb.setAttribute('aria-expanded',false)};
mb.onclick=()=>{const o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o)};
pb.onclick=()=>{const h=$('prod').hidden=!$('prod').hidden;pb.setAttribute('aria-expanded',!h)};
document.addEventListener('click',e=>{const a=e.target.closest('[data-place],[data-go]');if(!a){if(!e.target.closest('.bar'))shut();return}e.preventDefault();if(a.dataset.place)place(a.dataset.place);else focus(a.dataset.go);shut()});
$('pp').onclick=toggle;$('mAuto').onclick=auto;$('mMan').onclick=()=>S.ready&&manual();$('skip').onclick=skip;$('replay').onclick=replay;$('pClose').onclick=()=>{S.tour=-1;focus(null);cv.focus({preventScroll:true})};
$('rm').onclick=()=>{S.rm=!S.rm;S.spin=!S.rm;S.tv.fill(0);S.step=0;if(S.rm&&S.mode==='story'&&S.ready)S.t=STILL[cur()];if(S.rm&&move){cam=move.b.slice();move=null}ui()};
$('tP').onclick=()=>{S.spin=!S.spin;ui()};
const turn=d=>{const i=NAMES.indexOf(S.focus);if(i<0)return;if(S.rm)stg.live.tt[i]+=d*30*D;else S.tv[i]=d*1.5;S.dirty=true};$('tL').onclick=()=>turn(-1);$('tR').onclick=()=>turn(1);

/* ---------------------------------------------------------------- control deck */
/* The deck slides over the scene, so showing it never resizes the 3D view. It leaves after 3 s without use, but stays
   under a resting mouse or keyboard focus. It comes back near the bottom edge, from the handle, by a swipe up or by Tab. */
const dk=$('deck'),gr=$('grip');let dkT=0,my=-1;/* mouse height on screen, -1 when there is none */
const rest=()=>my>=innerHeight-dk.offsetHeight||!!dk.querySelector(':focus-visible');
function deck(on=true){clearTimeout(dkT);document.body.classList.toggle('deckon',on);gr.setAttribute('aria-expanded',on);if(on)dkT=setTimeout(()=>deck(rest()),3000)}
new ResizeObserver(()=>document.body.style.setProperty('--dkh',dk.offsetHeight+'px')).observe(dk);
for(const e of['pointerdown','pointerup','click','focusin','keydown'])dk.addEventListener(e,()=>deck());
document.addEventListener('pointermove',e=>{const m=e.pointerType==='mouse';my=m?e.clientY:-1;if(S.ready&&m&&!e.buttons&&(my>innerHeight-64||document.body.classList.contains('deckon')&&rest()))deck()});document.documentElement.addEventListener('pointerleave',()=>{my=-1});
let gy=null;gr.addEventListener('pointerdown',e=>{gy=e.clientY;gr.setPointerCapture(e.pointerId)});gr.addEventListener('pointermove',e=>{if(gy!==null&&gy-e.clientY>12){gy=null;deck()}});for(const e of['pointerup','pointercancel'])gr.addEventListener(e,()=>{gy=null});
gr.onclick=e=>{deck();if(!e.detail)$('pp').focus()};

/* ---------------------------------------------------------------- input */
/* pick by ray against the exhibit volumes and the entrance */
function pick(x,y){if(S.mode==='story'||S.focus||!eng.cam)return-1;const c=eng.cam,r=cv.getBoundingClientRect(),nx=(x-r.left)/r.width*2-1,ny=1-(y-r.top)/r.height*2,R=V.norm(V.cross(c.f,[0,1,0])),U=V.cross(R,c.f),d=V.norm(V.add(V.add(c.f,V.mul(R,(nx-c.sx)*c.tx)),V.mul(U,(ny-c.sy)*c.ty)));let best=1e9,id=-1;
 const hit=(o,yaw,lo,hi,k)=>{const a=yaw*D,ca=Math.cos(a),sa=Math.sin(a),p=V.sub(c.p,o),L=[p[0]*ca-p[2]*sa,p[1],p[0]*sa+p[2]*ca],E=[d[0]*ca-d[2]*sa,d[1],d[0]*sa+d[2]*ca];let n=0,f=1e9;for(let i=0;i<3;i++){const u=(lo[i]-L[i])/E[i],v=(hi[i]-L[i])/E[i];n=Math.max(n,Math.min(u,v));f=Math.min(f,Math.max(u,v))}if(n<f&&n<best){best=n;id=k}};
 PED.forEach((p,i)=>hit(p.c,p.yaw,[-p.w/2,0,-p.d/2],[p.w/2,i===1?1.35:1.85,p.d/2],i));hit([7.15,0,-19.25],0,[-1.35,0,-.2],[1.35,2.95,.2],3);return id}
const pts=new Map();let drag=null,pinch=0;
cv.addEventListener('pointerdown',e=>{if(!S.ready)return;pts.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId);if(pts.size===1)drag={x:e.clientX,y:e.clientY,far:0,id:pick(e.clientX,e.clientY)};else{drag=null;const[a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}});
cv.addEventListener('pointermove',e=>{if(!S.ready)return;const p=pts.get(e.pointerId);if(!p){if(e.pointerType==='mouse')hover(pick(e.clientX,e.clientY));return}const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(S.mode==='story')return;
 if(pts.size===2){const[a,b]=[...pts.values()],n=Math.hypot(a[0]-b[0],a[1]-b[1]);if(!S.focus){own();S.td=cl(S.td*pinch/Math.max(n,1),4.8,12.4)}pinch=n;return}
 if(!drag)return;drag.far+=Math.abs(dx)+Math.abs(dy);if(drag.far<6)return;cv.classList.add('grabbing');const i=NAMES.indexOf(S.focus);if(i>=0){const a=dx/cv.clientWidth*4.2;own();stg.live.tt[i]+=a;S.tv[i]=S.rm?0:cl(a*60,-3,3);S.held=1}else if(!S.focus){own();S.taz=cl(S.taz-dx/cv.clientWidth*1.5,-32*D,32*D);S.tel=cl(S.tel+dy/cv.clientHeight*.7,-6*D,14*D)}S.dirty=true});
const up=e=>{if(!pts.delete(e.pointerId))return;cv.classList.remove('grabbing');S.held=0;if(drag&&drag.far<6&&e.type==='pointerup'&&drag.id>=0)focus([...NAMES,'hq'][drag.id]);drag=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('pointerleave',()=>hover(-1));
cv.addEventListener('wheel',e=>{if(!S.ready||S.mode==='story'||S.focus)return;e.preventDefault();own();S.td=cl(S.td*Math.exp(cl(e.deltaY,-120,120)*.0011),4.8,12.4);S.dirty=true},{passive:false});
function own(){if(S.mode==='tour'){S.mode='explore';S.tour=-1;S.play=false;ui()}}
function hover(i){if(i===S.hover)return;S.hover=i;cv.classList.toggle('hit',i>=0);cv.classList.toggle('grab',i<0&&S.mode!=='story');[...$('spots').children].forEach((b,k)=>b.classList.toggle('hot',k===i));S.dirty=true}
[...$('spots').children].forEach((b,k)=>{b.onmouseenter=()=>hover(k);b.onmouseleave=()=>hover(-1)});
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Escape'){if(nav.classList.contains('open')||!$('prod').hidden){shut();return}if(S.focus){S.tour=-1;focus(null);cv.focus({preventScroll:true})}return}
 if(!S.ready||(document.activeElement!==cv&&document.activeElement!==document.body))return;const k=e.key;if(k===' '){e.preventDefault();toggle();return}if(S.mode==='story')return;const l=k==='ArrowLeft'?-1:k==='ArrowRight'?1:0,u=k==='ArrowUp'?1:k==='ArrowDown'?-1:0;
 if(S.focus){if(l&&S.focus!=='hq'){e.preventDefault();own();turn(l)}return}if(l||u){e.preventDefault();own();S.taz=cl(S.taz+l*6*D,-32*D,32*D);S.tel=cl(S.tel+u*3*D,-6*D,14*D)}else if(k==='+'||k==='='||k==='-'){own();S.td=cl(S.td*(k==='-'?1.1:.9),4.8,12.4)}S.dirty=true});

/* ---------------------------------------------------------------- frame */
const tm=document.createElement('canvas').getContext('2d');let size=[0,0],spots=[];
function resize(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;size=[w,h];const dpr=devicePixelRatio||1,r=(hq?Math.min(dpr*1.5,1.5):Math.min(dpr,eng.low?1.6:1.5))*scale;/* desktop High Quality: 1.5x, never above the V1.0 cap of 1.5 */eng.resize(Math.max(64,Math.round(w*r)),Math.max(64,Math.round(h*r)));stat.res=eng.w+'x'+eng.h;spots=[...$('spots').children].map(b=>[b,b.offsetWidth,b.offsetHeight]);S.dirty=true}
const near0=a=>a-Math.round(a/TAU)*TAU;
function live(dt){const L=stg.live,st=S.mode==='story',f=NAMES.indexOf(S.focus);L.hover=S.hover<3?S.hover:-1;if(st)return false;let on=false;
 for(let i=0;i<3;i++){const own=i===f;if(own){if(!S.held){if(S.rm)S.tv[i]=0;else{const w=S.spin?.13:0;S.tv[i]+=(w-S.tv[i])*(1-Math.exp(-dt*1.6));L.tt[i]+=S.tv[i]*dt}}}else{const e=near0(L.tt[i]);S.tv[i]=0;L.tt[i]=S.rm?0:e*Math.exp(-dt*2.2);if(Math.abs(L.tt[i])<1e-4)L.tt[i]=0}}
 for(const[r,i]of[[0,0],[1,2]]){const w=i===f||Math.abs(near0(L.tt[i]))>.05?.55:0;L.raise[r]=S.rm?w:L.raise[r]+(w-L.raise[r])*(1-Math.exp(-dt*2.4))}
 const dw=S.focus==='hq'?82:cam&&cam[2]<-17.2?82:24;if(L.door===null)L.door=24;const dv=dw-L.door;L.door=S.rm?dw:L.door+dv*(1-Math.exp(-dt*(dv>0?2.6:1.5)));
 const k=S.rm?1:1-Math.exp(-dt*7);S.az+=(S.taz-S.az)*k;S.el+=(S.tel-S.el)*k;S.d+=(S.td-S.d)*k;return on}
/* labels: plinth front of each exhibit, and the entrance lintel */
const AN=[...PED.map(p=>{const a=p.yaw*D,z=p.d/2+.02;return[p.c[0]+z*Math.sin(a),.24,p.c[2]+z*Math.cos(a)]}),[7.15,3.0,-19.1]];
function labels(){const on=S.ready&&S.mode!=='story'&&!S.focus&&!(move&&move.s<.75);const vp=eng.vp,[w,h]=size;spots.forEach(([b,bw,bh],i)=>{const p=AN[i],c=vp[3]*p[0]+vp[7]*p[1]+vp[11]*p[2]+vp[15],x=((vp[0]*p[0]+vp[4]*p[1]+vp[8]*p[2]+vp[12])/c*.5+.5)*w,y=(.5-(vp[1]*p[0]+vp[5]*p[1]+vp[9]*p[2]+vp[13])/c*.5)*h,v=on&&c>.5&&x>-20&&x<w+20&&y>40&&y<h+30;b.classList.toggle('on',v);if(v)b.style.transform=`translate(${cl(x-bw/2,8,w-bw-8).toFixed(1)}px,${cl(y-bh/2,64,h-bh-40).toFixed(1)}px)`})}
/* the sign follows the corners of the sign panel; shown only for the HQ view, once the camera is past the door */
function sign(){const el=$('hqSign'),on=S.ready&&S.focus==='hq'&&cam[2]<-19.3;el.classList.toggle('on',on);if(!on)return;const vp=eng.vp,[w,h]=size,pt=(x,y)=>{const z=-26.2,c=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];return[((vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/c*.5+.5)*w,(.5-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/c*.5)*h]},a=pt(6.825,3.35),b=pt(9.125,2.25),s=el.style;s.transform=`translate(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px)`;s.width=(b[0]-a[0]).toFixed(1)+'px';s.height=(b[1]-a[1]).toFixed(1)+'px';s.fontSize=((b[1]-a[1])*.1).toFixed(1)+'px'}
/* gallery: each artwork, its label and a soft wall wash are flat layers fitted to the room with a perspective transform */
const GAL=Stage.GAL,wall=GAL.art.map(([f,n])=>{const g=document.createElement('i'),m=document.createElement('img'),t=document.createElement('b');m.dataset.src=`assets/gallery/${f}.png`;m.alt='';
 /* each frame is the button for its page: the document click handler already opens whatever data-place names */
 const b=document.createElement('button');b.type='button';b.dataset.place=n.toLowerCase();b.append(document.createElement('span'));$('gal').append(g,m,t,b);return[g,m,t,b]});
/* the monitor on the counter: its picture is a flat layer too */
const scr=document.createElement('div');scr.className='scr';scr.innerHTML='<strong></strong><span>MFREX HQ</span>';$('gal').append(scr);
/* HQ: the desk monitor leads Home and the PC tower leads back to the showroom. The hit areas follow the objects as
   projected by the camera; the old buttons stay for the keyboard, and for any screen where an object is out of reach. */
const hqHit=(id,enName,bmName)=>{const b=document.createElement('button');b.type='button';b.className='hqo';b.id=id;b.dataset.labEn=enName;b.dataset.labBm=bmName;b.setAttribute('aria-label',enName);
 const s=document.createElement('em')/* not a span: the gallery styles its spans */;s.dataset.en=enName;s.dataset.bm=bmName;s.textContent=enName;s.setAttribute('aria-hidden','true');b.append(s);$('gal').append(b);return b};
const hqMon=hqHit('hqMon','Return to Home','Kembali ke Utama'),hqPc=hqHit('hqPc','Back to Showroom','Kembali ke Bilik Pameran');
hqMon.dataset.place='home';hqPc.onclick=()=>$('pClose').onclick();
let hqShown=false,hqHint=0;
/* the old buttons show only to someone moving by keyboard: a script moving focus must not bring them back */
addEventListener('keydown',e=>{if(e.key==='Tab')document.body.classList.add('kb')},true);addEventListener('pointerdown',()=>document.body.classList.remove('kb'),true);
function hqOff(){if(!hqShown)return;hqShown=false;clearTimeout(hqHint);document.body.classList.remove('hqobj');$('gal').classList.remove('hint')}
function hqObj(pt){const C=GAL.screen,T=1.128,pc=C.x-1.08,
 box=(x0,x1,y0,y1,z0,z1)=>{const p=[];for(const x of[x0,x1])for(const y of[y0,y1])for(const z of[z0,z1])p.push(pt(x,y,z));const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]},
 cvr=cv.getBoundingClientRect(),pn=$('panel'),pr=pn.hidden||!pn.offsetParent&&getComputedStyle(pn).position!=='fixed'?null:pn.getBoundingClientRect();
 let ok=true;
 for(const[b,r]of[[hqMon,box(C.x-.41,C.x+.41,T+.11,T+.59,-24.64,-24.595)],[hqPc,box(pc-.11,pc+.11,T,T+.46,-24.85,-24.42)]]){
  const w=Math.max(r[2]-r[0],44),h=Math.max(r[3]-r[1],44),x=(r[0]+r[2]-w)/2,y=(r[1]+r[3]-h)/2;
  b.style.transform=`translate(${x}px,${y}px)`;b.style.width=w+'px';b.style.height=h+'px';
  const X=x+cvr.left,Y=y+cvr.top;if(x<0||y<0||x+w>size[0]||y+h>size[1]||pr&&pr.width&&X<pr.right&&X+w>pr.left&&Y<pr.bottom&&Y+h>pr.top)ok=false}
 document.body.classList.toggle('hqobj',ok);
 /* show both names for a moment on arrival, so touch visitors can tell the objects can be used */
 if(!hqShown){hqShown=true;$('gal').classList.add('hint');hqHint=setTimeout(()=>$('gal').classList.remove('hint'),3200)}}

/* where every frame fits on screen the frames are the HQ menu; narrower windows keep the menu panel */
/* the five artworks are fetched only once the HQ view is entered, then decoded ahead of the fade-in */
let galLoaded=false;
function galload(){if(galLoaded||S.focus!=='hq')return;galLoaded=true;for(const[,m]of wall){m.src=m.dataset.src;m.decode().catch(()=>{})}}
function galnav(){galload();document.body.classList.toggle('galnav',S.focus==='hq'&&size[0]/size[1]>=1.48)}
$('hqBack').onclick=()=>$('pClose').onclick();
function fit(el,W,H,p){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=p,a1=x1-x2,a2=x3-x2,a3=x0-x1+x2-x3,b1=y1-y2,b2=y3-y2,b3=y0-y1+y2-y3,den=a1*b2-a2*b1,g=(a3*b2-a2*b3)/den,h=(a1*b3-a3*b1)/den;
 el.style.transform=`matrix3d(${(x1-x0+g*x1)/W},${(y1-y0+g*y1)/W},0,${g/W},${(x3-x0+h*x3)/H},${(y3-y0+h*y3)/H},0,${h/H},0,0,1,0,${x0},${y0},0,1)`}
function gallery(){galnav();const on=S.ready&&S.focus==='hq'&&cam[2]<-19.3;$('gal').classList.toggle('on',on);if(!on){hqOff();return}const vp=eng.vp,[w,h]=size,pt=(x,y,z)=>{const c=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];return[((vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/c*.5+.5)*w,(.5-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/c*.5)*h]},
 /* left edge of a picture on this wall is the deeper end (smaller z) */
 rect=(x,z,dz,top,bot)=>[pt(x,top,z-dz),pt(x,top,z+dz),pt(x,bot,z+dz),pt(x,bot,z-dz)],ha=GAL.h-2*(GAL.bar+GAL.mat),H=GAL.h/2;
 const C=GAL.screen;fit(scr,390,220,[pt(C.x-C.w,C.y1,C.z),pt(C.x+C.w,C.y1,C.z),pt(C.x+C.w,C.y0,C.z),pt(C.x-C.w,C.y0,C.z)]);
 GAL.art.forEach(([,,z,y],i)=>{const[g,m,t,b]=wall[i];fit(b,200,288,rect(GAL.wall-.09,z,GAL.w/2,y+H,y-H-.25));fit(g,300,100,rect(GAL.wall-.005,z,GAL.w*.6,y+H+.32,y+H));fit(m,200,300,rect(GAL.wall-.047,z,ha*(m.naturalWidth/m.naturalHeight||2/3)/2,y+ha/2,y-ha/2)/* width follows the file, so nothing is stretched or cropped */);fit(t,550,95,rect(GAL.wall-.005,z,GAL.w*.55,y-H-.06,y-H-.25))});hqObj(pt)}
function draw(dt){if(size[0]!==cv.clientWidth||size[1]!==cv.clientHeight)resize();live(dt);stepCam(dt);stg.set(S.mode==='story'?S.t:END,S.rm?6:S.clock);eng.cam=stg.lens({v:cam,syM:cam[10]},size[0]/size[1]);eng.render(eng.cam,S.rm?0:S.clock);labels();sign();gallery();rail()}
let pt=0;
/* adaptive resolution. Steps down after a sustained slow spell (the V1.1 rule) and, at High Quality only, climbs back
   one step after a sustained smooth spell. A step up that has to be taken back doubles the wait before the next try. */
const STEPS=[1,.85,.7225,.614125,.55],AR={i:0,slow:0,t:0,n:0,bad:0,good:0,wait:3000,since:0,hold:0,up:false};
function step(d){AR.i+=d;scale=STEPS[AR.i];AR.up=d<0;AR.since=0;AR.hold=1500;AR.slow=AR.t=AR.n=AR.bad=AR.good=0;size=[0,0]/* the next draw reallocates, then renders: no blank frame */}
function adapt(raw){if(raw>=250)return;/* a stall is not load */AR.since+=raw;if(AR.hold>0){AR.hold-=raw;return}
 const trial=AR.up&&AR.since<15000;AR.slow=raw>21?AR.slow+1:Math.max(0,AR.slow-2);
 if(AR.slow>(trial?20:45)&&AR.i<STEPS.length-1){if(trial)AR.wait=Math.min(AR.wait*2,96000);step(1);return}
 if(AR.up&&!trial){AR.up=false;AR.wait=3000}
 if(eng.low||!AR.i)return;
 AR.t+=raw;AR.n++;if(raw>18)AR.bad++;if(AR.t<3000)return;
 AR.good=AR.bad<=AR.n*.05?AR.good+AR.t:0;AR.t=AR.n=AR.bad=0;if(AR.good>=AR.wait)step(-1)}
function frame(now){requestAnimationFrame(frame);if(!S.ready||document.hidden||eng.gl.isContextLost()){pt=0;return}const raw=pt?now-pt:16;pt=now;const dt=Math.min(raw,50)/1000;
 if(raw<250){stat.n++;stat.ms.push(raw);if(stat.ms.length>1200)stat.ms.shift()}
 if(S.rm){if(S.play){S.wait2=(S.wait2||0)+dt;if(S.mode==='story'&&S.wait2>4){S.wait2=0;const i=cur();if(S.t>=END)toTour();else cut(()=>{S.t=STILL[Math.min(i+1,6)];S.play=true})}else if(S.mode==='tour'){S.wait-=dt;if(S.wait<=0)next()}}else S.wait2=0;if(!S.dirty)return;S.dirty=false;draw(0);return}
 S.clock+=dt;if(S.mode==='story'&&S.play){const c=cur();S.t=Math.min(END,S.t+dt);if(cur()!==c)ui();if(S.t>=END){S.step+=dt;if(S.step>1.6)toTour()}}
 if(S.mode==='tour'&&S.play){S.wait-=dt;if(S.wait<=0)next()}
 draw(dt);
 if(!q.has('t'))adapt(raw)}
function toTour(){settle();S.mode='tour';S.tour=-1;S.az=S.el=0;cam=orbit();vel.fill(0);S.step=0;next()}

/* ---------------------------------------------------------------- language */
function setLang(l){lang=l;try{localStorage.setItem('mfrex-lang',l)}catch{/* storage blocked: choice lasts for this visit */}say()}
function say(){document.documentElement.lang=lang==='bm'?'ms':'en';document.title=(lang==='bm'?'Bilik Pameran 3D':'3D Showroom')+' | MFREX';for(const e of document.querySelectorAll('[data-en]'))e.textContent=e.dataset[lang];for(const e of document.querySelectorAll('[data-lab-en]'))e.setAttribute('aria-label',lang==='bm'?e.dataset.labBm:e.dataset.labEn);
 for(const k of['en','bm'])$(k).setAttribute('aria-pressed',k===lang);[...$('rail').querySelectorAll('button')].forEach((b,i)=>{b.title=T(CH[i][1]);b.setAttribute('aria-label',`${T('Chapter')} ${i+1}: ${b.title}`)});
 wall.forEach(([,,t,b],i)=>{const n=GAL.art[i][1],s=T(n[0]+n.slice(1).toLowerCase());t.textContent=s.toUpperCase();b.setAttribute('aria-label',s)});scr.firstChild.textContent=T('Welcome');
 if(down){$('fbTitle').textContent=$('chap').textContent=T(down[0]);$('fbText').textContent=T(down[1]);return}
 if(S.focus)panel(S.focus);size=[0,0]/* label widths changed */;ui()}
$('en').onclick=()=>setLang('en');$('bm').onclick=()=>setLang('bm');

/* ---------------------------------------------------------------- start */
function fail(title,text,btn){S.ready=false;down=[title,text];$('fallback').hidden=false;$('fbBtn').hidden=!btn;document.body.dataset.state='fallback';say();$('intro').classList.remove('on');$('veil').classList.add('off');for(const b of document.querySelectorAll('.deck button,[data-go]'))b.disabled=true}
$('fbBtn').onclick=()=>location.reload();
const bar=async x=>{$('loadBar').style.transform=`scaleX(${x})`;await new Promise(r=>setTimeout(r))};
async function start(){say();const t0=performance.now();
 const small=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900;
 try{if(q.has('nogl'))throw Error('WebGL2 is not available');const ql=q.get('q')||(small?'low':'high');hq=ql!=='low'&&matchMedia('(pointer:fine)').matches;eng=new RU.Engine(cv,ql,hq)}catch(x){fail('The 3D showroom cannot run here','This browser or device does not provide WebGL2. The products are listed below.');return}
 try{const js=new Promise((r,j)=>{const s=document.createElement('script');s.src='assets/scene-data.js';s.onload=r;s.onerror=()=>j(Error('Scene data could not be loaded'));document.head.append(s)});eng.compile();await js;await bar(.15);await eng.ready();await bar(.3);stg=new Stage(eng);await stg.build(bar)}
 catch(x){console.error(x);fail('The 3D showroom could not start','Something went wrong while loading the scene. Reload to try again.',1);return}
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('The 3D view stopped','The graphics device was reset. Reload to continue.',1)});
 await bar(1);stat.gpu=eng.gpu;resize();S.ready=true;
 if(q.has('t')){S.t=cl(+q.get('t')||0,0,END);S.play=false}else if(S.rm)toEnd();else S.play=true;
 draw(0);stat.load=Math.round(performance.now()-t0);$('load').hidden=true;$('veil').classList.add('off');ui();deck();if(Object.hasOwn(INFO,q.get('view')))focus(q.get('view'));if(queue){queue();queue=null}requestAnimationFrame(frame)}
document.addEventListener('visibilitychange',()=>{pt=0});addEventListener('resize',()=>{S.dirty=true});
RU.app={S,focus,chapter,skip,replay,auto,manual,cut,draw,get eng(){return eng},get stg(){return stg},get cam(){return cam}};
start();
})();
