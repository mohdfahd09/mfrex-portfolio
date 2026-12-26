/* MFREX Home hero: the C1 Keystone Animation V2.3 on the Home stage. engine.js and plates.js are unchanged copies of the frozen release;
   scene.js is that release with the V5.1 letter positions, and wordmark-v51.js supplies the letters. This file replaces the stand-alone player (app.js).
   The whole assembly plays in 15.5 s (monument 12, letters and reveal 3.5), then the maintenance loop at normal speed, again on every visit. One canvas, no iframe.
   Reduced motion shows the finished monument. Without WebGL2 the still artwork (home.webp) stays. */
(function(){
  const dir=document.currentScript.src.replace(/[^/]*$/,''), sec=document.getElementById('home'), box=sec&&sec.querySelector('.c1h'), pb=sec&&sec.querySelector('.tm-pz'), sk=sec&&sec.querySelector('.c1-sk'), art=sec&&sec.querySelector('.art');
  if(!box||!pb||!sk||!art)return;
  const cv=box.firstElementChild, calm=matchMedia('(prefers-reduced-motion: reduce)'), phone=matchMedia('(max-width:900px)'), small=Math.min(screen.width,screen.height)<=600;
  let eng=null, state=0, t=0, w=0, R=null, user=false, seen=true, raf=0, last=0, q=1, slow=0, cnt=0, late=0, v=[1440,900,1]; /* state: 0 not asked, 1 loading, 2 ready, 3 not available */
  const END=()=>C1Scene.END, held=()=>document.documentElement.classList.contains('cj-hold'), K=.6133; /* K: artwork pixels per workshop pixel */
  /* Film time: w = seconds on screen, t = seconds in the original sequence. One smooth curve through the knots below, so the speed never jumps.
     Each knot is an event of the assembly (scene.js); the third value below 1 slows the film into a lock, so the part can be seen to settle. */
  const KN=[[0,0],[1,3.9],[2.6,6.7],[3.5,7.6,.45],[4.2,8.5],[5,9.4,.45],[5.6,10.45],[7.6,14.5,.45],[8.5,17.2],[9.8,20.3],[11.2,22.3,.3],[12,23.7],[13.7,28.1],[14.4,30.2],[15.5,32.4]];
  const ALL=KN[KN.length-1][0], KW=KN.map(k=>k[0]), KT=KN.map(k=>k[1]), SEC=KN.slice(1).map((k,i)=>(k[1]-KT[i])/(k[0]-KW[i])),
    KD=KN.map((k,i)=>(!i?3:i===KN.length-1?1:2/(1/SEC[i-1]+1/SEC[i]))*(k[2]||1)); /* harmonic mean of the neighbours: never runs backwards */
  function film(a){
    if(a>=ALL)return KT[KN.length-1]+a-ALL; let i=0; while(a>=KW[i+1])i++; const h=KW[i+1]-KW[i],u=(a-KW[i])/h,u2=u*u,u3=u2*u;
    return(2*u3-3*u2+1)*KT[i]+(u3-2*u2+u)*h*KD[i]+(3*u2-2*u3)*KT[i+1]+(u3-u2)*h*KD[i+1]}
  /* Frame: monument and plinth letters stand between the header and the information panel, in the right half. On phones they are centred. */
  function rest(){
    if(R)return R; const W=cv.clientWidth,H=cv.clientHeight; if(phone.matches)return R=[W/2-24*H/1590,H*.53,H/1590,915]; /* phones: equal space left of the wordmark and right of the lift */
    const w=art.offsetWidth,h=art.offsetHeight,k=Math.max(w/1536,h/1024),p=getComputedStyle(art).objectPosition.split(' ').map(a=>parseFloat(a)/100),lay=box.parentNode,
      top=e=>{let y=0;for(;e&&e!==sec;e=e.offsetParent)y+=e.offsetTop;return y},pl=sec.querySelector('.pillars'),hd=document.querySelector('.bar'),dk=document.querySelector('.dock'),B=box.clientWidth,
      up=hd.getBoundingClientRect().bottom+14-lay.offsetTop,dn=(pl.offsetLeft+pl.offsetWidth>B*.6?top(pl):sec.offsetHeight-dk.offsetHeight-24)-14-lay.offsetTop;
    const s=Math.max(Math.min(K*k,B*.5/1180,(dn-up)/1410),H/2650), x=Math.min(Math.max(art.offsetLeft+(w-1536*k)*p[0]+1095.4*k,B*.5+600*s),B-480*s); /* right half, whole wordmark inside the window */
    const z=s*.8; /* Owner UAT 04: the whole scene at 80%; the wordmark keeps its left edge, so the scene moves towards the centre */
    const edge=Math.max(...[...sec.querySelectorAll('.copy h1,.copy p,.actions>*,.tm-ctl')].map(e=>{let r=e.matches('.tm-ctl')?130:e.offsetWidth; /* both buttons at their widest label */ for(;e&&e!==sec;e=e.offsetParent)r+=e.offsetLeft;return r})),go=Math.max(0,Math.min(B*.05,x-594*s-edge-20)); /* Owner UAT 05: 5% further left, less where the copy is close */
    return R=[x-594*(s-z)-go-cv.offsetLeft,Math.min((up+dn)/2,up-14+880*z),z,915]} /* high enough to keep the crane rail behind the header */
  /* The original camera moves, kept small, so nothing travels into the copy, under the header or behind the panel */
  function view(){
    const d=cv.width/cv.clientWidth,[mx,my,k,y0]=rest(),c=t>=END()?[1440,900,1]:C1Scene.view(t),s=k*(1+(c[2]-1)*.03);
    v=[1440+(phone.matches?0:(c[0]-1440)*.15)-(mx-cv.clientWidth/2)/s,y0-(my-cv.clientHeight/2)/s,s];
    return[v[0],v[1],s*d]}
  function draw(){
    const d=Math.min(devicePixelRatio||1,2)*q,w=Math.round(cv.clientWidth*d),h=Math.round(cv.clientHeight*d); if(!w||!h)return;
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    const f=C1Scene.frame(eng,t,{idle:false,still:calm.matches,rt:t,wc:w,view:view(),low:q<.7});
    eng.render(f)}
  const going=()=>state===2&&!sec.hidden&&seen&&!document.hidden&&!calm.matches&&!user&&!held();
  function loop(now){
    raf=0; if(!going())return;
    const g=last?now-last:0; last=now; if(g>26)slow++; if(++cnt>=50){if(slow>30&&q>.55)q=Math.max(.55,q*.82);cnt=slow=0} /* a slow device gets a smaller picture, as in the release */
    const x=window.MFC1.ext&&window.MFC1.ext(now,w); w=x!=null?x:w+Math.min(.05,g/1000); t=film(w); /* with sound on, the audio clock leads */ label(); draw(); raf=requestAnimationFrame(loop)}
  /* One small button beside Pause: Skip intro while the assembly runs, Replay afterwards */
  const L=[['Skip intro','Langkau intro'],['Replay','Main semula']]; let lb=-1;
  function label(){const i=w>=ALL?1:0; if(i===lb)return; lb=i; const s=sk.firstElementChild; s.dataset.en=L[i][0]; s.dataset.bm=L[i][1]; s.textContent=L[i][document.documentElement.lang==='ms'?1:0]}
  function sync(){
    if(!sec.hidden&&!state)load();
    pb.setAttribute('aria-pressed',String(user||held()));
    if(state===2&&!raf&&going()){last=0;raf=requestAnimationFrame(loop)}}
  function fail(){state=3;clearTimeout(late);pb.hidden=sk.hidden=true;box.dataset.on='';art.style.opacity='';cancelAnimationFrame(raf)}
  let asked=0;
  function load(){
    state=1; asked=performance.now(); if(!document.createElement('canvas').getContext('webgl2'))return fail();
    art.style.opacity=0; late=setTimeout(()=>{art.style.opacity=''},2500); /* slow connection: the still artwork waits with the visitor */
    const get=f=>new Promise((ok,no)=>{const e=document.createElement('script');e.async=false;e.src=dir+f;e.onload=ok;e.onerror=no;document.head.append(e)});
    Promise.all(['plates.js','engine.js','wordmark-v51.js','scene.js'].map(get)).then(async()=>{
      const lights=await C1WordmarkV51(); eng=new C1Engine(cv); eng.BX=lights; await eng.load(C1_PLATES,small);
      for(const x of[8,16,21,26,END()+1]){t=x;draw();await new Promise(r=>setTimeout(r))} /* unseen frames first, so the first visible second is smooth */
      clearTimeout(late); state=2; restart(); box.dataset.on='1'; art.style.opacity=0; pb.hidden=sk.hidden=false; sync()}).catch(e=>{console.warn(e);fail()})}
  function restart(){w=calm.matches?ALL+5:0;t=film(w);last=0;R=null;label();if(!sec.hidden)draw()}
  let was=sec.hidden;
  new MutationObserver(()=>{if(sec.hidden===was)return;was=sec.hidden;if(!was&&state===2)restart();sync()}).observe(sec,{attributes:true,attributeFilter:['hidden']});
  new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;sync()}).observe(sec.querySelector('.stage'));
  {const ro=new ResizeObserver(()=>{R=null;if(state===2&&!raf&&!sec.hidden)draw()}); ro.observe(cv); ro.observe(sec.querySelector('.copy')); ro.observe(sec.querySelector('.pillars'))}
  document.addEventListener('visibilitychange',sync); document.addEventListener('cj-hold',sync);
  calm.addEventListener('change',()=>{if(state===2)restart();sync()});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});
  pb.addEventListener('click',()=>{const h=held();user=h?false:!user;if(h)MFCJ.free();sync()});
  sk.addEventListener('click',()=>{if(w>=ALL)restart();else{w=ALL;t=film(w);label();draw()} user=false; if(held())MFCJ.free(); sync()});
  /* cinematic.js asks where an artwork point is on screen, so the Home to About light opens on the monument itself */
  window.MFC1={at(x,y){if(state!==2)return null;const r=cv.getBoundingClientRect(),z=r.width/cv.clientWidth;return[r.left+(((x-212.1)/K-v[0])*v[2]+cv.clientWidth/2)*z,r.top+(((y-50)/K-v[1])*v[2]+cv.clientHeight/2)*z,v[2]/K*z]},
    /* seconds until the assembly ends, for the Auto Journey */left(){const go=state===2||state===1&&performance.now()-asked<8000; return !go||user||calm.matches?0:state===1||was!==sec.hidden?ALL:Math.max(0,ALL-w)},
    get t(){return t},get w(){return w},get all(){return ALL},film,ext:null,get running(){return going()},set(x){w=x;t=film(w);user=true;label();sync();draw()}};
  sync();
})();
