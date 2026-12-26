/* MFREX 3D Showroom sound V2.0 (Owner-accepted mix).
   One effect at a time. Each cue comes from what the scene is doing; a more important moment fades out a lesser one,
   a lesser one is simply left out. Plain <audio> elements, so it also works when the page is opened from disk.
   Nothing plays before the visitor turns sound on, and sound stops when the visitor leaves the page. */
(function(){
'use strict';
if(!window.RU)return;

/* name: file, priority, seconds it holds the floor, seconds before it may be heard again */
const DEF={
  robot:  ['B_01_robot_arm',0,2.6,7],
  trolley:['A_02_trolley',1,2.4,6],
  camera: ['B_07_camera_transition',2,1.6,2],
  grip:   ['B_03a_grip',2,.8,1.5],
  release:['B_03b_release',2,.9,1.5],
  align:  ['C_04_alignment',3,1.4,3],
  lock:   ['B_05_assembly_lock',4,1.4,1.2],
  chime:  ['C_08_signature_chime',5,2.4,4],
  impact: ['A_06_unveil_impact',6,2.4,4]
};
const clip={},last={};
for(const k in DEF){clip[k]=new Audio('assets/sfx/'+DEF[k][0]+'.wav');clip[k].preload='none'}
const music=new Audio('../assets/music/B_R2_loop_23s_padded_128k.m4a');
music.preload='none';
music.addEventListener('timeupdate',()=>{if(music.currentTime>=23.9)music.currentTime=1});

/* Manual Explore confirmation: the first note of the V2.0 signature chime, 260 ms */
const tap=new Audio('assets/sfx/C_08_confirm_short.wav');tap.preload='none';
let on=false,fxOn=true,muOn=false /* RC2.4: no background music in the Showroom (Owner, 26 Dec 2026) */,clock=0,now=null,duck=1,quiet=0;
const log=[];

/* ---------------------------------------------------------------- toolbar: navy glass that gets out of the way */
const box=document.createElement('div');box.id='sfxui';
box.innerHTML=
 '<style>#sfxui[hidden]{display:none}#sfxui{position:fixed;left:12px;top:64px;z-index:19;display:flex;gap:6px;align-items:flex-start;max-width:calc(100vw - 24px);color:#fff;font:600 12px/1 "Segoe UI",system-ui,sans-serif}'+
 '#sfxui button{min-width:40px;min-height:40px;padding:0 11px;border-radius:8px;border:1px solid rgba(255,255,255,.28);background:rgba(10,22,52,.25);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff;font:inherit;cursor:pointer;text-shadow:0 1px 3px #000}'+
 '#sfxui button[aria-pressed=true]{border-color:#8DB4FF;box-shadow:inset 0 -2px 0 #8DB4FF}#sfxui button:focus-visible,#sfxui input:focus-visible{outline:2px solid #fff;outline-offset:2px}'+
 '#sfxbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;transition:opacity .35s,visibility .35s}#sfxui.idle #sfxbar{opacity:0;visibility:hidden}'+
 '#sfxbar label{display:flex;align-items:center;gap:6px;min-height:40px;padding:0 10px;border-radius:8px;background:rgba(10,22,52,.25);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);text-shadow:0 1px 3px #000}#sfxui input{width:74px;accent-color:#8DB4FF}'+
 '@media(prefers-reduced-motion:reduce){#sfxbar{transition:none}}</style>'+
 '<button type="button" id="sfxKey" aria-expanded="true" aria-controls="sfxbar">&#9834;</button>'+
 '<div id="sfxbar"><button type="button" id="sfxOn" aria-pressed="false"></button>'+
 '<button type="button" id="sfxFx" aria-pressed="true">SFX</button><button type="button" id="sfxMu" aria-pressed="true"></button>'+
 '<label><span id="sfxL1">SFX</span><input id="sfxVol" type="range" min="0" max="1" step=".05" value=".75"></label>'+
 '<label><span id="sfxL2"></span><input id="muVol" type="range" min="0" max="1" step=".05" value=".3"></label>'+
 '<button type="button" id="sfxRe"></button></div>';
box.hidden=true;document.body.append(box);
const el=id=>document.getElementById(id);
let lang='';
function words(){
  const l=document.documentElement.lang==='ms'?'ms':'en';if(l===lang&&el('sfxOn').textContent)return;lang=l;const m=l==='ms';
  el('sfxOn').textContent=on?(m?'Senyapkan':'Mute'):(m?'Hidupkan bunyi':'Sound on');
  el('sfxMu').textContent=el('sfxL2').textContent=m?'Muzik':'Music';
  el('sfxRe').textContent=m?'Main semula':'Replay';
  el('sfxKey').setAttribute('aria-label',m?'Kawalan bunyi':'Sound controls');
}
let hideT=0;
function show(yes){
  clearTimeout(hideT);box.classList.toggle('idle',!yes);el('sfxKey').setAttribute('aria-expanded',yes);
  if(yes)hideT=setTimeout(()=>{if(box.matches(':hover')||box.querySelector(':focus-visible'))show(true);else show(false)},3500);
}
el('sfxKey').onclick=()=>show(true); /* hover has usually shown the bar already: never hide on click */
box.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();el('sfxKey').focus();show(false)}});
box.addEventListener('pointerdown',()=>show(true));box.addEventListener('focusin',()=>show(true));
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.clientY<130)show(true)});

/* ---------------------------------------------------------------- playing */
const vol=()=>+el('sfxVol').value;
function level(){music.volume=Math.max(0,Math.min(1,+el('muVol').value*duck))}
function fade(a){const v=a.volume;let i=4;const t=setInterval(()=>{i--;a.volume=v*i/4;if(i<=0){clearInterval(t);a.pause()}},30)}
function cue(name){
  if(clock<quiet)return; /* Manual Explore was just chosen: its transition has no machine or camera sounds */
  const[,pri,hold,again]=DEF[name];
  if(clock-(last[name]??-99)<again)return;
  if(now&&clock<now.until&&pri<=now.pri)return;
  if(now&&clock<now.until&&now.name!==name)fade(clip[now.name]);
  now={name,pri,until:clock+hold};last[name]=clock;log.push([name,+clock.toFixed(1)]);
  if(!on||!fxOn)return;
  const a=clip[name];a.currentTime=0;a.volume=vol();a.play().catch(()=>{});
  if(pri>=5){duck=.55;level()}
}
function hush(){for(const k in clip)clip[k].pause();now=null}

/* ---------------------------------------------------------------- what the scene is doing */
let P=null,arm=[0,0],rolling=[false,false,false,false];
const MARKS=[[5.45,'align'],[6.85,'lock'],[8.45,'lock'],[14.45,'impact'],[15.85,'lock'],[40.6,'chime']];
function read(){
  const A=RU.app,S=A.S,g=A.stg;
  if(!S.ready||!g||!g.H)return null;
  return{t:S.mode==='story'?S.t:RU.Stage.END,story:S.mode==='story',focus:S.focus,
    arm:[g.tA(S.mode==='story'?S.t:RU.Stage.END),g.tB(S.mode==='story'?S.t:RU.Stage.END)],
    cart:[0,1,2,3].map(i=>g.carrier(i,S.mode==='story'?S.t:RU.Stage.END)),
    gal:el('gal').classList.contains('on')};
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function tick(dt){
  if(dt<=0)return;clock+=dt;words();
  box.hidden=!RU.app.S.ready||document.body.dataset.state==='fallback';
  if(duck<1){duck=Math.min(1,duck+dt*.2);level()}
  const c=read();if(!c)return;
  if(!P){P=c;return}
  const jump=Math.abs(c.t-P.t)>.6||P.story!==c.story;
  if(jump){hush();cue('camera');arm=[0,0];rolling=[false,false,false,false]}
  else if(c.story&&c.t>P.t){
    /* most important first, so a lesser cue in the same frame is left out rather than cut off */
    for(const[at,name]of MARKS)if(P.t<at&&c.t>=at)cue(name);
    for(const k in RU.Stage.HOLD){const[from,to]=RU.Stage.HOLD[k];
      if(P.t<from&&c.t>=from)cue('grip');
      if(P.t<to&&c.t>=to)cue('release')}
    for(let i=0;i<4;i++){
      const a=RU.Stage.AGV[i],seen=c.t>a.in[0]&&c.t<a.out[1],v=seen?dist(c.cart[i],P.cart[i])/dt:0;
      if(!rolling[i]&&v>.6){rolling[i]=true;cue('trolley')}else if(v<.05)rolling[i]=false}
    for(let r=0;r<2;r++){
      const v=dist(c.arm[r],P.arm[r])/dt;
      if(v>.9){if(arm[r]<=0)cue('robot');arm[r]=1}else if(v<.1)arm[r]-=dt}
  }
  if(c.focus!==P.focus)cue('camera');
  if(c.gal&&!P.gal)cue('chime');
  P=c;
}
let prev=0;
(function loop(ts){requestAnimationFrame(loop);const dt=prev?Math.min(ts-prev,100)/1000:0;prev=ts||0;if(!document.hidden&&!window.SFX?.manual)tick(dt)})(0);
document.addEventListener('visibilitychange',()=>{prev=0;if(document.hidden){hush();music.pause()}else if(on&&muOn)music.play().catch(()=>{})});

/* ---------------------------------------------------------------- controls */
function power(v){
  on=v;el('sfxOn').setAttribute('aria-pressed',v);lang='';words();
  if(v){for(const k in clip)if(clip[k].preload==='none'){clip[k].preload='auto';clip[k].load()} /* fetched only once sound is wanted */
    tap.preload='auto';tap.load();
    if(muOn){if(music.currentTime<1)music.currentTime=1;level();music.play().catch(()=>{})}}else{hush();tap.pause();music.pause()}
}
/* RC2.4: sound follows the site's setting (mfrex-audio, ON unless the visitor turned it off) */
const wanted=()=>{try{return JSON.parse(localStorage.getItem('cj:mfrex-audio'))?.sfx!==false}catch{return true}};
el('sfxOn').onclick=()=>{power(!on);try{localStorage.setItem('cj:mfrex-audio',JSON.stringify({sfx:on}))}catch{/* no storage: this visit only */}};
addEventListener('pageshow',e=>{if(e.persisted&&wanted())power(true)});
el('sfxFx').onclick=()=>{fxOn=!fxOn;el('sfxFx').setAttribute('aria-pressed',fxOn);if(!fxOn){hush();tap.pause()}};
el('sfxMu').onclick=()=>{muOn=!muOn;el('sfxMu').setAttribute('aria-pressed',muOn);if(on&&muOn){level();music.play().catch(()=>{})}else music.pause()};
el('mMan').addEventListener('click',()=>{
  hush();quiet=clock+.8;log.push(['confirm',+clock.toFixed(1)]);
  if(on&&fxOn){tap.currentTime=0;tap.volume=vol()*.6;tap.play().catch(()=>{})}
});
el('sfxVol').oninput=()=>{if(now)clip[now.name].volume=vol()};
el('muVol').oninput=level;el('sfxMu').style.display='none';el('muVol').closest('label').style.display='none';
el('sfxRe').onclick=()=>{if(!on)power(true);P=null;hush();for(const k in last)delete last[k];RU.app.replay()};
/* leaving the Showroom silences it, and coming back with Back does not restart it on its own */
addEventListener('pagehide',()=>{if(on)power(false)});

words();show(true);
if(wanted())power(true);
window.SFX={log,tick,manual:false,get on(){return on},playing:()=>Object.keys(clip).filter(k=>!clip[k].paused).concat(music.paused?[]:['music']),errors:()=>Object.keys(clip).filter(k=>clip[k].error)};
})();
