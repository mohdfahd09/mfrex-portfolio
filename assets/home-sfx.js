/* MFREX Home hero sound, precision sync.
   One clock: while sound is on, the audio device's clock drives the film, so picture and sound cannot drift apart, and
   each sound is scheduled ahead on that clock. Cue moments are the visible contacts in scene.js (film time t).
   The accepted V2.0 sounds: one-shots are trimmed of their silent lead-in; the trolley and servo sounds are looped from
   their steady part and follow the speed of the loads and arms.
   RC2.7: follows the site's saved sound setting and starts by itself when the browser allows it, otherwise on the first tap,
   click or key that is not on a control. Mute pressed here is remembered. No music. */
(function(){
'use strict';
const sec=document.getElementById('home'),sk=sec&&sec.querySelector('.c1-sk'),AC=window.AudioContext||window.webkitAudioContext;
if(!sk||!window.MFC1||!AC)return;
const SRC=document.currentScript.src.replace(/[^/]*$/,'');

/* [film t of the visible contact, sound, level, longest seconds]  contact = the part is within about a pixel of its seat */
const CUES=[[7.44,'B_05_assembly_lock',.8,1.2],[9.24,'B_05_assembly_lock',.8,1.2],[14.34,'B_05_assembly_lock',.9,1.3],
  [20.93,'B_03a_grip',.7,.6],[22.19,'A_06_unveil_impact',1,2.3],
  [25.26,'B_03a_grip',.4,.14],[25.56,'B_03a_grip',.4,.14],[26.27,'B_03a_grip',.4,.14],[26.67,'B_03a_grip',.4,.14],[27.17,'B_03a_grip',.4,.14],[28.06,'B_03a_grip',.45,.2],
  [30.2,'C_08_signature_chime',.8,2.7]];

/* movement, from the same keys scene.js uses */
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const seen=x=>1-ss(150,185,Math.abs(x)); /* a load or arm outside the frame makes no sound */
const LOADS=[[3.9,6.7,-215],[5.7,8.5,215],[10.5,13.2,232],[17.5,20.1,-232]].map(([a,b,d])=>t=>d*(1-ss(a,b,t)));
const trolleySpeed=(t0,t1,h)=>Math.max(...LOADS.map(x=>Math.abs(x(t1)-x(t0))/h*seen(x((t0+t1)/2))));
const armX=t=>t<22?190+(43-190)*ss(17.9,20,t):43+(190-43)*ss(22.7,25.2,t), armGrip=t=>ss(20.3,21,t)*(1-ss(22.35,22.9,t));
const armSpeed=(t0,t1,h)=>(Math.abs(armX(t1)-armX(t0))*seen(armX((t0+t1)/2))+Math.abs(armGrip(t1)-armGrip(t0))*40)/h;

let ac=null,made=null,auto=false,failed=false,tapped=false,frame=0,ctx=null,hits,motion,buf={},loops={},on=false,t0=null,live=[],lastW=0,given=null,busy=false,plan=[];
const b=document.createElement('button');b.type='button';b.className='c1-sk c1-snd';b.hidden=true;b.setAttribute('aria-pressed','false');
const s=document.createElement('span');b.append(s);sk.after(b);
const words=()=>{const m=document.documentElement.lang==='ms',x=on?(m?'Senyap':'Mute'):(m?'Bunyi':'Sound');if(s.textContent!==x){s.dataset.en=on?'Mute':'Sound';s.dataset.bm=on?'Senyap':'Bunyi';s.textContent=x}};

function lead(a){const d=a.getChannelData(0);let p=0;for(let i=0;i<d.length;i++)p=Math.max(p,Math.abs(d[i]));let i=0;while(Math.abs(d[i])<p*.1)i++;return Math.max(0,i/a.sampleRate-.002)}
/* a seamless loop from the steady part of a sound */
function loopOf(a,from,to,x){const r=a.sampleRate,d=a.getChannelData(0),i0=Math.round(from*r),n=Math.round((to-from)*r),m=Math.round(x*r),o=ctx.createBuffer(1,n-m,r),c=o.getChannelData(0);
  let p=0;for(let i=0;i<n-m;i++){let v=d[i0+i];if(i<m){const k=i/m;v=v*Math.sqrt(k)+d[i0+n-m+i]*Math.sqrt(1-k)}c[i]=v;p=Math.max(p,Math.abs(v))}for(let i=0;i<c.length;i++)c[i]/=p;return o}
const newAC=()=>ac||(ac=new AC({latencyHint:'interactive'}));
const prepare=()=>made||(made=build().catch(e=>{made=null;throw e})); /* one load, one audio device, however it is asked */
async function build(){
  if(!window.MFC1SOUNDS)await new Promise((ok,no)=>{const e=document.createElement('script');e.src=SRC+'home-sfx-data.js';e.onload=ok;e.onerror=no;document.head.append(e)});
  const c=newAC();hits=c.createGain();motion=c.createGain();hits.gain.value=.8;motion.gain.value=.8;hits.connect(c.destination);motion.connect(c.destination);
  for(const[k,v]of Object.entries(window.MFC1SOUNDS)){const bin=atob(v),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);buf[k]=await c.decodeAudioData(u.buffer)}
  ctx=c;loops.trolley=loopOf(buf.A_02_trolley,.6,1.7,.25);loops.servo=loopOf(buf.B_01_robot_arm,.9,2.0,.25)}

/* what is being heard right now, on the audio clock */
function heard(now){const c=ctx.currentTime,late=c-(ctx.outputLatency||ctx.baseLatency||0),x=ctx.getOutputTimestamp?ctx.getOutputTimestamp():null;
  if(!x||!(x.performanceTime>0))return late; /* the device has not started reporting yet */
  const h=x.contextTime+(now-x.performanceTime)/1000;return h<c+.05&&h>c-1?h:late}
const filmW=t=>{let a=0,z=MFC1.all+2;for(let i=0;i<30;i++){const m=(a+z)/2;MFC1.film(m)<t?a=m:z=m}return a};

function stop(){t0=null;given=null;for(const[src,g]of live){try{g.gain.cancelScheduledValues(0);g.gain.setTargetAtTime(0,ctx.currentTime,.012);src.stop(ctx.currentTime+.06)}catch(e){}}live=[];plan=[]}
function voice(buffer,bus){const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=buffer;src.connect(g);g.connect(bus);live.push([src,g]);return[src,g]}
function schedule(w){
  stop();t0=ctx.currentTime+.12-w;lastW=w;
  for(const[t,name,level,len]of CUES){const at=filmW(t);if(at<w-.02)continue;
    const[src,g]=voice(buf[name],hits),when=t0+at,off=lead(buf[name]),dur=Math.min(len,buf[name].duration-off);
    g.gain.setValueAtTime(level,when);g.gain.setTargetAtTime(0,when+dur*.7,dur*.1);src.start(when,off);src.stop(when+dur);plan.push({name,t,at,when})}
  const all=MFC1.all,h=.02,n=Math.floor((all-w)/h);if(n<2)return;
  for(const[loop,speed,ref,level]of[[loops.trolley,trolleySpeed,150,.3],[loops.servo,armSpeed,110,.26]]){
    const curve=new Float32Array(n);
    for(let i=0;i<n;i++){const x=w+i*h,v=speed(MFC1.film(x),MFC1.film(x+h),h);curve[i]=v<5?0:level*Math.sqrt(Math.min(1,v/ref))}
    curve[n-1]=0;const[src,g]=voice(loop,motion);src.loop=true;g.gain.value=0;g.gain.setValueCurveAtTime(curve,t0+w,n*h);src.start(t0+w);src.stop(t0+all+.1)}}

/* the film asks this for its time: null lets it run on its own clock */
MFC1.ext=(now,w)=>{
  if(!on||t0===null||w>=MFC1.all)return null;
  if(given!==null&&Math.abs(w-given)>.3)return null; /* replayed or skipped since the last frame */
  return given=Math.max(w,heard(now+16)-t0)}; /* +16 ms: the frame reaches the screen one refresh after it is drawn */

function tick(){
  const hide=sk.hidden;if(b.hidden!==hide)b.hidden=hide;words();
  autoStart();
  if(!on||!ctx||busy)return;
  const w=MFC1.w,d=w-lastW;
  if(!MFC1.running||document.hidden){if(t0!==null)stop();lastW=w;return} /* paused, or Home left */
  if(d<-.3||d>.5){stop();lastW=w;if(w<MFC1.all-.01)schedule(w);return}       /* replay arms the cues again; skip is silent */
  if(t0===null&&w<MFC1.all)schedule(w);
  lastW=w}
(function loop(){requestAnimationFrame(loop);tick()})();

async function set(v){
  on=v;b.setAttribute('aria-pressed',v);words();
  if(!v){if(ctx)stop();return}
  busy=true;
  try{const made=prepare();if(ctx)ctx.resume();await made;await ctx.resume()}catch(e){console.warn(e);on=false;busy=false;b.setAttribute('aria-pressed',false);words();return}
  busy=false;if(!on||sec.hidden)return;
  if(MFC1.w<MFC1.all)sk.click();sk.click(); /* start the assembly again, so it is heard from the first movement */
  lastW=MFC1.w;schedule(MFC1.w)}
const MUTE='mfrex-c1-mute';
const wanted=()=>{try{if(localStorage.getItem(MUTE)==='1')return false;const p=JSON.parse(localStorage.getItem('mfrex-audio'));return !p||p.sfx!==false}catch(e){return true}};
function autoStart(){
  if(on){if(auto&&++frame%20===0&&!wanted()){auto=false;set(false)}return} /* sound switched off elsewhere on the site */
  if(sec.hidden||document.hidden||!MFC1.running||MFC1.w>=MFC1.all){tapped=false;return}
  if(busy||failed||document.readyState!=='complete'||!wanted())return;
  if(!ctx){if(!made)prepare().catch(e=>{failed=true;console.warn(e)});return}
  if(ctx.state!=='running')return; /* blocked by the browser: wait for the visitor */
  const late=MFC1.w>=4; /* the first sound comes after this, so before it the film is joined without restarting */
  if(late&&!tapped)return;
  tapped=false;auto=on=true;b.setAttribute('aria-pressed',true);words();
  if(late){sk.click();sk.click()}
  lastW=MFC1.w;schedule(MFC1.w)}
function gesture(e){
  if(!e.isTrusted||on||b.contains(e.target)||!wanted())return;
  if(e.type==='keydown'&&/^(Tab|Escape|Shift|Control|Alt|Meta|CapsLock)$/.test(e.key))return;
  newAC().resume().catch(()=>{}); /* must happen inside the gesture */
  if(!sec.hidden&&!(e.target.closest&&e.target.closest('a,button,input,select,textarea,label,[role=button],#snd')))tapped=true}
for(const v of['click','touchend','keydown','pointerup'])document.addEventListener(v,gesture,true);
b.onclick=()=>{auto=false;try{on?localStorage.setItem(MUTE,'1'):localStorage.removeItem(MUTE)}catch(e){}set(!on)};
addEventListener('pagehide',()=>{auto=false;if(on)set(false)});
window.MFC1SFX={tick,get on(){return on},get ctx(){return ctx},get hits(){return hits},get motion(){return motion},get plan(){return plan},get sounding(){return live.length}};
})();
