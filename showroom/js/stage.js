/* MFREX Robotic Unveiling: showroom parts, two rail robots and the choreography.
   Everything before END is a pure function of time t, so Replay, Skip and chapter jumps always give the same result.
   An object is carried only by the matrix of the gripper that holds it: object = hand x inverse(grip). No position is ever keyed for a carried object. */
(function(){'use strict';
const{V,M,Mesh}=RU,PI=Math.PI,D=PI/180,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*x*(x*(x*6-15)+10)},bump=(t,a,u,d)=>t<a?0:t<a+u?ss(a,a+u,t):Math.exp(-(t-a-u)/d);
const MT={wall:1,alu:2,steel:3,dsteel:4,navy:7,rubber:8,chrome:10,stone:13,body:14,white:15,dgrey:17,win:21,line:28,blueL:29,soff:32};
const GY=6.75,L1=2.25,L2=2.10,BZ=-10.30,SHY=GY-1.16,END=45,ZA=-14.4;
const CH=[[0,'Robots assemble the C1 Keystone'],[14.9,'The showroom is revealed'],[19.6,'spacNeX vessel is placed'],[25.6,'dekuNeX scheduling exhibit is placed'],[31.2,'recNeX logistics exhibit is placed'],[36.6,'Exhibits illuminate and activate'],[40.4,'Robots retract and the HQ entrance opens']];
const PED=[{c:[-3.98,0,-9.55],yaw:9,w:3.25,d:1.62},{c:[.30,0,-7.92],yaw:1.5,w:2.36,d:1.42},{c:[4.55,0,-9.75],yaw:-9,w:3,d:1.8}];
/* keyed vectors: Hermite curve, full stop at normal keys, smooth pass at 'via' keys (monotone, so it never overshoots) */
function track(K){const n=K[0].v.length,T=K.map((k,i)=>k.via&&i&&i<K.length-1?Array.from({length:n},(_,j)=>{const a=(k.v[j]-K[i-1].v[j])/(k.t-K[i-1].t),b=(K[i+1].v[j]-k.v[j])/(K[i+1].t-k.t);return a*b<=0?0:2*a*b/(a+b)}):new Array(n).fill(0));
 return t=>{if(t<=K[0].t)return K[0].v;let i=1;while(i<K.length&&t>K[i].t)i++;if(i===K.length)return K[i-1].v;const a=K[i-1],b=K[i],h=b.t-a.t,s=(t-a.t)/h,s2=s*s,s3=s2*s;return a.v.map((v,j)=>v*(2*s3-3*s2+1)+T[i-1][j]*h*(s3-2*s2+s)+b.v[j]*(3*s2-2*s3)+T[i][j]*h*(s3-s2))}}
const RX=a=>M.cols([1,0,0],[0,Math.cos(a),Math.sin(a)],[0,-Math.sin(a),Math.cos(a)],[0,0,0]);
/* grips: hand pose inside the object's own frame */
const grip=(g,pitch,roll)=>M.mul(M.T(...g),RX(pitch*D),M.RY(roll*D));
const G={DL:{g:[-.792,4.656,1.792],p:90,r:0,q:.216},DR:{g:[.792,4.656,1.792],p:90,r:0,q:.216},K:{g:[0,2.148,1.792],p:90,r:0,q:.216},E0:{g:[.160,1.525,.037],p:0,r:77,q:.259},E1:{g:[.07,1.11,-.125],p:0,r:90,q:.374},E2:{g:[.3955,1.228,-.141],p:0,r:-13,q:.196}};
for(const k in G){G[k].m=grip(G[k].g,G[k].p,G[k].r);G[k].i=M.inv(G[k].m)}
/* wrist key from the pose the held object must have */
const at=(k,o,yaw,th,lift,q,t,via)=>{const m=M.mul(M.T(...o),M.RY(yaw*D),M.T(...G[k].g));return{t,via,v:[m[12],m[13],m[14],th,lift,G[k].p,G[k].p?0:yaw+G[k].r,q]}};
const w=(t,p,th,lift,pitch,roll,q,via)=>({t,via,v:[...p,th,lift,pitch,roll,q]});
const O=.34,A0=[-7.4,.45,-9.55],B1=[7.7,.45,-9.55],K0=[2.7,.15,-12.346];
const TA=[at('DL',[-1.5,-1.4,ZA+2.4],0,90,0,.216,0),at('DL',[-.14,-1.9,ZA+2],0,90,0,.216,2.1,1),at('DL',[-.14,-1.9,ZA],0,90,0,.216,3.8),at('DL',[-.14,0,ZA],0,90,0,.216,5.2),at('DL',[0,0,ZA],0,90,0,.216,5.8),at('DL',[0,0,ZA],0,90,0,.216,7.1),at('DL',[0,0,ZA],0,90,0,O,7.5),at('DL',[0,0,ZA+.5],0,90,0,O,8.1,1),w(9.0,[-1.1,3.9,-10.7],95,0,80,0,O,1),w(12.4,[-5.2,3.1,-9.4],122,0,0,40,.36),
 at('E0',[A0[0],1.2,A0[2]],13,125,0,O,19.0),at('E0',A0,13,125,0,O,20.4),at('E0',A0,13,125,0,G.E0.q,20.9),at('E0',[A0[0],1.25,A0[2]],13,125,0,G.E0.q,21.9),at('E0',[-3.98,1.25,-9.55],9,134,0,G.E0.q,23.6),at('E0',[-3.98,.80,-9.55],9,134,0,G.E0.q,24.6),at('E0',[-3.98,.80,-9.55],9,134,0,O,25.1),at('E0',[-3.98,1.75,-9.55],9,134,0,O,26.1),w(28.6,[-4.7,3.7,-9.45],128,0,0,40,.30),w(37.6,[-4.7,3.7,-9.45],128,0,0,40,.30),w(41.6,[-3.32,3.02,-9.25],139.29,0,0,0,.30)];
const TB=[at('DR',[1.7,-1.15,ZA+2.4],0,90,0,.216,0),at('DR',[.14,-1.9,ZA+2],0,90,0,.216,2.3,1),at('DR',[.14,-1.9,ZA],0,90,0,.216,4.0),at('DR',[.14,0,ZA],0,90,0,.216,5.4),at('DR',[0,0,ZA],0,90,0,.216,5.9),at('DR',[0,0,ZA],0,90,0,.216,7.1),at('DR',[0,0,ZA],0,90,0,O,7.5),at('DR',[0,0,ZA+.5],0,90,0,O,8.1,1),w(8.8,[.85,3.9,-10.7],90,0,90,0,O,1),
 at('K',V.add(K0,[0,0,.45]),0,90,0,O,9.9),at('K',K0,0,90,0,O,10.4),at('K',K0,0,90,0,G.K.q,10.8),at('K',V.add(K0,[0,.12,0]),0,90,0,G.K.q,11.3),at('K',[0,.27,K0[2]],0,90,.25,G.K.q,12.7,1),at('K',[0,.10,ZA],0,90,.5,G.K.q,14.0),at('K',[0,0,ZA],0,90,.5,G.K.q,14.5),at('K',[0,0,ZA],0,90,.5,O,14.9),at('K',[0,0,ZA+.6],0,90,.3,O,15.6,1),w(17.2,[2.7,3.0,-9.9],72,0,40,45,.38,1),w(20.2,[7.0,2.9,-9.4],60,0,0,90,.43),
 at('E1',[B1[0],1.0,B1[2]],0,60,.2,.43,21.6),at('E1',B1,0,60,.4,.43,22.7),at('E1',B1,0,60,.4,G.E1.q,23.2),at('E1',[B1[0],1.4,B1[2]],0,62,.2,G.E1.q,24.3),at('E1',[.30,1.4,-7.92],1.5,100,.5,G.E1.q,27.2),at('E1',[.30,.80,-7.92],1.5,100,.8,G.E1.q,28.5),at('E1',[.30,.80,-7.92],1.5,100,.8,.43,29.0),at('E1',[.30,1.5,-7.92],1.5,100,.4,.43,29.9),
 at('E2',[B1[0],1.15,B1[2]],0,50,0,O,32.2),at('E2',B1,0,50,.2,O,33.0),at('E2',B1,0,50,.2,G.E2.q,33.4),at('E2',[B1[0],1.2,B1[2]],0,48,0,G.E2.q,34.1),at('E2',[4.55,1.2,-9.75],-9,46,0,G.E2.q,35.3),at('E2',[4.55,.80,-9.75],-9,46,0,G.E2.q,36.1),at('E2',[4.55,.80,-9.75],-9,46,0,O,36.5),at('E2',[4.55,1.7,-9.75],-9,46,0,O,37.4),w(38.4,[5.05,3.6,-9.55],40,0,0,0,.30),w(41.9,[5.05,2.90,-9.55],36.87,0,0,0,.30)];
/* who holds what, and when: [object, from, to, robot] */
const HOLD={DL:[-1,7.3,'A'],DR:[-1,7.3,'B'],K:[10.6,14.7,'B'],E0:[20.65,24.85,'A'],E1:[22.95,28.75,'B'],E2:[33.2,36.3,'B']};
/* carriers: x or z travel, [t0,t1,from,to] */
const AGV=[{id:'K',in:[.6,8.6,14.6,2.7],out:[11.6,15.2,2.7,14.8],z:-11.95,top:1},{id:'E0',ax:1,x:-7.4,in:[12.6,19.2,3.2,-9.55],out:[22.4,26.6,-9.55,3.4]},{id:'E1',in:[15.6,20.8,14.8,7.7],out:[24.6,27.6,7.7,14.8],z:-9.55},{id:'E2',in:[27.9,31.6,14.8,7.7],out:[34.4,37.4,7.7,14.8],z:-9.55}];
const C=(t,p,l,tan,pb,o={})=>({t,via:!o.stop,v:[...p,...l,tan,o.sx||0,o.sy||0,pb]});
const HERO=[0,3,0,0,3,-10,.45,0,-.04,4.6];
const CAM=[C(0,[-5.6,1.35,-3.4],[-.4,3.75,-13.4],.47,1.6,{stop:1}),C(4.2,[-3.7,1.7,-4.0],[0,3.8,-13.6],.47,1.6),C(7.6,[-1.2,2.2,-4.2],[.5,3.6,-13.8],.46,1.6),C(10.6,[3.7,2.1,-5.3],[1.5,2.7,-12.6],.42,1.8),C(14.2,[2.3,1.8,-6.0],[.1,2.6,-14.2],.42,1.8),{t:19.4,v:HERO},
 C(21.4,[-2.4,2.5,-3.4],[-5.6,1.7,-9.6],.42,1.6),C(24.6,[-2.2,2.3,-4.0],[-4.0,1.5,-9.6],.41,1.6,{stop:1}),C(28.0,[1.1,2.4,-2.9],[.6,1.5,-8.4],.42,1.6,{stop:1}),C(29.6,[1.3,2.5,-2.8],[1.0,1.6,-8.6],.42,1.6),C(32.8,[3.0,2.5,-3.4],[6.2,1.7,-9.7],.42,1.6),C(36.3,[2.7,2.4,-3.9],[4.6,1.5,-9.8],.41,1.6,{stop:1}),{t:40.6,v:HERO}];
const SHOT={hero:{v:HERO},spacnex:{v:[-2.5,2.15,-5.15,-3.98,1.42,-9.55,.42,-.30,0,.7],syM:.56},dekunex:{v:[.75,2.2,-4.75,.30,1.0,-7.92,.42,-.32,0,.2],syM:.56},recnex:{v:[3.7,2.45,-5.6,4.55,1.18,-9.75,.42,-.32,0,.7],syM:.56},hq:{v:[7.15,1.95,-19.8,7.15,1.95,-26.4,.60,-.107,-.12,0],syM:.34}};
/* HQ gallery, right wall: [file, label, centre z, centre y]. Three above, two centred below; artworks are 2:3. */
const GAL={screen:{x:7.73,w:.39,y0:1.258,y1:1.698,z:-24.593},wall:10.8,w:1,h:1.19,bar:.075,mat:.06,art:[['01_ABOUT','ABOUT',-25.47,2.83],['02_TECHNOLOGY','TECHNOLOGY',-24.35,2.83],['03_PRODUCTS','PRODUCTS',-23.23,2.83],['04_INNOVATION','INNOVATION',-24.91,1.3],['05_PLAYGROUND','PLAYGROUND',-23.79,1.3]]};
const HUB=[[-1.03,-.53,.20],[-.02,-.21,.27],[.62,.44,.24],[1.03,-.58,.22],[.98,.42,.18]],ARC=[[0,1,.20],[1,3,.22],[1,2,.18],[2,4,.10],[3,4,.18]];

class Stage{
 constructor(e){this.e=e;this.tA=track(TA);this.tB=track(TB);this.tC=track(CAM);this.live={tt:[0,0,0],door:null,raise:[0,0],hover:-1}}
 async build(tick){const e=this.e,S=RU_SCENE,s=atob(S.data),buf=new ArrayBuffer(s.length),u8=new Uint8Array(buf);for(let i=0;i<s.length;i++)u8[i]=s.charCodeAt(i);S.data=null;this.S=S;const N=S.nodes,mk=(...n)=>{const m=new Mesh();for(const k of n)m.load(N[k],buf);return m},I=this.I={},add=(k,m,o)=>I[k]=e.add(k,e.mesh(m,o&&o.dyn),o);
  const mats=S.mats.slice(0,45);for(let i=0;i<8;i++)mats.push([3,...S.lights[i].slice(9,12),1]);
  /*ARCHC-BEGIN Concept C: edits to the static architecture only, made while it loads. Robots, platforms and C1
    are separate nodes; materials they share with the architecture are reassigned per piece, never changed. */
  const near=(a,b)=>Math.abs(a-b)<.006,rowsEdit=([off,n],w,fn)=>{const f=new Float32Array(buf,off,n*w);let k=0;for(let i=0;i<n;i++){if(fn(f.subarray(i*w,i*w+w))===false)continue;f.copyWithin(k*w,i*w,i*w+w);k++}return[off,k]};
  N.static={...N.static,
   box:rowsEdit(N.static.box,14,r=>{const[m,x,y,z,hx]=r;
    /* HQ panel edges move 45 mm behind the jambs: 5 mm from their inner faces they showed through (depth precision) */
    if(m===38){if(near(x,4.975)){r[1]=4.9475;r[4]=.3525}else if(near(x,9.975)){r[1]=10;r[4]=1}else if(near(x,7.15))r[4]=1.85}
    else if(m===2&&near(z,-26.991)&&hx<.02)return false;/* three rear wall hairlines */
    else if(m===2&&near(x,-2.99)&&near(z,-26.975))r[0]=1;/* rear glazing end post reads as wall */
    else if((m===2||m===4)&&Math.abs(z+19.102)<.01&&x>5&&x<9.3&&y<4.4)r[0]=54;/* entrance frame: dark stone */
    else if(m===2&&(near(y,5.74)&&near(z,-19.18)||near(y,.05)&&near(z,-19.015)||near(y,6.385)&&near(z,-18.95)))r[0]=53;/* fascia, base strip, rail posts */}),
   cyl:rowsEdit(N.static.cyl,8,r=>{const m=r[0];
    if(m===38)return false;/* the vertical ribs round the entrance */
    if(m===2&&(near(r[2],6.92)&&near(r[5],6.92)||near(r[1],-9.55)))r[0]=53;/* handrail, column collars */
    else if(m===39&&near(r[1],-9.55))r[0]=55;/* columns */})};
  mats.push([0,.045,.048,.055,.70],[0,.040,.043,.050,.85],[0,.52,.50,.47,.70]);/* 53 matte trim, 54 frame stone, 55 column stone */
  mats[1]=[12,.06,.09,.165,.85];mats[38]=[0,.10,.13,.20,.85];/* matte navy wall panels, smooth HQ panels */
  /*ARCHC-END*/
  /*HQD-BEGIN HQ Signature Reception, Option A Phase 1. Edits only what sits inside the HQ room, made while it loads.
    Shared showroom materials are untouched; the room uses its own slots 56 to 63. */
  const HC=7.975,inRoom=(x,y,z)=>x>5&&x<11&&z>-26.75&&z<-19.6&&y>-.1&&y<5.69;
  N.static={...N.static,
   box:rowsEdit(N.static.box,14,r=>{const[m,x,y,z]=r;if(!inRoom(x,y,z))return;
    if(m===3||m===34)return false;/* old slatted screen */
    if(m===39)r[0]=x>10.5?57:56;else if(m===31)r[0]=61;/* veined stone walls and glossy floor */}),
   cyl:rowsEdit(N.static.cyl,8,r=>{if(inRoom((r[1]+r[4])/2,(r[2]+r[5])/2,(r[3]+r[6])/2))return false;/* old pendants */})};
  {const[po,no,mo,c,lo,sc]=N.static.tri,TP=new Uint16Array(buf,po,c*9),TN=new Int8Array(buf,no,c*9),TM=new Uint8Array(buf,mo,c);let k=0;
   for(let q=0;q<c;q++){if(inRoom(...[0,1,2].map(a=>lo[a]+TP[q*9+a]/65535*sc)))continue;TP.copyWithin(k*9,q*9,q*9+9);TN.copyWithin(k*9,q*9,q*9+9);TM[k++]=TM[q]}
   N.static.tri=[po,no,mo,k,lo,sc]/* old desk */}
  /* the two ceiling lights of the room become cove lights at the back and front of the oak coffer (lamp 7, the entrance soffit, is unchanged) */
  S.lights[5].splice(0,9,HC-1.9,4.645,-26.3,3.8,0,0,0,0,.3);S.lights[6].splice(0,9,HC-1.9,4.645,-20.2,3.8,0,0,0,0,.3);
  mats.push([12,.33,.30,.255,.85],[0,.028,.050,.135,.85],[0,.045,.076,.185,.80],[0,.62,.59,.53,.70],[0,.46,.235,.092,.80],[13,.25,.22,.18,.60],[0,.030,.030,.036,.80],[3,1.15,.86,.52,1]);
  /* 56 stone wall, 57 navy, 58 sign navy, 59 frame stone, 60 oak, 61 floor, 62 shadow base, 63 warm light */
  const hqRoom=()=>{const h=new Mesh(),s=(m,x0,x1,y0,y1,z0,z1,r=.008)=>h.slab(m,x0,x1,y0,y1,z0,z1,r),B=-26.43;
   /* ceiling: oak coffer inside a lowered stone rim */
   s(60,5.73,10.22,4.66,4.73,-25.9,-19.54);s(11,5.14,5.75,4.48,4.73,-26.41,-19.52,.012);s(11,10.2,10.81,4.48,4.73,-26.41,-19.52,.012);s(11,5.73,10.22,4.48,4.73,-26.42,-25.88,.012);s(11,5.73,10.22,4.48,4.73,-20.32,-19.52,.012);/* front rim hides the second light */
   for(const x of[6.75,9.2])for(const z of[-21.7,-23.5,-25.0])s(63,x-.14,x+.14,4.63,4.68,z-.14,z+.14,.004);
   /* feature wall */
   s(57,HC-1.5,HC+1.5,0,3.9,B,-26.28);for(const a of[-1,1])s(57,HC+a*1.45-.15,HC+a*1.45+.15,0,4.1,B+.005,-26.1,.015);
   s(57,HC-1.32,HC+1.32,3.8,4.1,B+.01,-26.12,.015);s(63,HC-1.15,HC+1.15,3.72,3.77,-26.22,-26.16,.004);s(58,HC-1.15,HC+1.15,2.25,3.35,-26.31,-26.2,.012);
   /* two exhibition niches, left empty until the artifact phase */
   for(const c of[HC-2.175,HC+2.175]){const x0=c-.48,x1=c+.48;s(57,x0+.07,x1-.07,.9,3.3,B,-26.35);s(59,x0,x0+.14,.81,3.39,B+.005,-26.03,.016);s(59,x1-.14,x1,.81,3.39,B+.005,-26.03,.016);
    for(const[a,b]of[[.81,.95],[2.04,2.16],[3.25,3.39]])s(59,x0+.11,x1-.11,a,b,B+.01,-26.05,.012);for(const y of[1.98,3.19])s(63,x0+.18,x1-.18,y,y+.04,-26.16,-26.1,.004)}
   /* reception counter, 3.0 m, on a recessed shadow base. It sits 0.245 m towards the door axis: seen from the
      camera, which stands on that axis, its centre then falls under the centre of the feature wall */
   const CC=HC-.245;s(62,CC-1.38,CC+1.38,0,.13,-24.88,-24.31);for(const a of[-1,1])s(57,CC+a*1.0-.45,CC+a*1.0+.45,.11,1.06,-24.95,-24.2,.02);
   s(58,CC-.57,CC+.57,.11,1.055,-24.92,-24.28);s(59,CC-1.5,CC+1.5,1.04,1.13,-25.01,-24.13,.02);
   /* on the counter top: monitor (centre), PC tower (left), a small container ship model (right) */
   {const T=1.128,pc=CC-1.08,sh=CC+1.04;
    s(2,CC-.17,CC+.17,T,T+.018,-24.74,-24.5,.008);s(2,CC-.035,CC+.035,T+.018,T+.14,-24.665,-24.63,.006);s(2,CC-.41,CC+.41,T+.11,T+.59,-24.64,-24.595,.012);
    s(15,pc-.11,pc+.11,T,T+.46,-24.85,-24.42,.018);s(62,pc-.075,pc+.075,T+.04,T+.42,-24.43,-24.413,.004);s(29,pc-.009,pc+.009,T+.09,T+.3,-24.415,-24.407,.002);s(29,pc-.02,pc+.02,T+.36,T+.385,-24.415,-24.407,.002);
    s(60,sh-.34,sh+.34,T,T+.035,-24.72,-24.46,.006);for(const a of[-1,1])s(62,sh+a*.2-.025,sh+a*.2+.025,T+.03,T+.08,-24.64,-24.54,.004);
    s(18,sh-.37,sh+.34,T+.075,T+.12,-24.66,-24.52,.015);s(15,sh-.39,sh+.38,T+.115,T+.175,-24.67,-24.51,.018);s(15,sh+.365,sh+.445,T+.13,T+.175,-24.625,-24.555,.018);
    [[19,22],[22,15],[18,19],[19,18],[22]].forEach((col,i)=>col.forEach((m,j)=>s(m,sh-.17+i*.102,sh-.17+i*.102+.092,T+.176+j*.058,T+.228+j*.058,-24.645,-24.535,.004)));
    s(15,sh-.34,sh-.21,T+.17,T+.31,-24.645,-24.535,.008);s(15,sh-.36,sh-.19,T+.305,T+.335,-24.66,-24.52,.004);s(62,sh-.325,sh-.225,T+.265,T+.29,-24.538,-24.53,.002);s(22,sh-.31,sh-.255,T+.33,T+.4,-24.62,-24.57,.01)}
   /* gallery: thick matte charcoal frames (slot 62) with an off-white mat (the existing white, slot 15); app.js lays the artworks on the mats */
   for(const[,,z,y]of GAL.art){const x=GAL.wall,W=GAL.w/2,H=GAL.h/2,b=GAL.bar;
    for(const a of[-1,1]){s(62,x-.09,x+.005,a>0?y+H-b:y-H,a>0?y+H:y-H+b,z-W,z+W,.006);s(62,x-.09,x+.005,y-H+b,y+H-b,a>0?z+W-b:z-W,a>0?z+W:z-W+b,.006)}
    s(15,x-.045,x+.004,y-H+b-.004,y+H-b+.004,z-W+b-.004,z+W-b+.004,.002)}
   return h};
  /*HQD-END*/
  e.materials(mats);e.lights(S.lights);await tick(.35);
  const st=mk('static');for(let i=0;i<8;i++){const l=S.lights[i],a=l.slice(0,3),u=l.slice(3,6),v=l.slice(6,9);st.quad(45+i,a,V.add(a,u),V.add(V.add(a,u),v),V.add(a,v))}add('static',st,{probe:true});await tick(.5);
  /* outside the V3 frame: service bay on the right, ceiling and wall continued towards the viewer */
  const x=new Mesh();x.slab(MT.wall,11,11.4,0,9.5,-8.3,3).slab(MT.wall,11,11.4,4.4,9.5,-13,-8.3).slab(53,10.94,11.08,0,4.52,-13.08,-12.92,.01).slab(53,10.94,11.08,0,4.52,-8.38,-8.22,.01).slab(53,10.94,11.08,4.36,4.52,-13,-8.3,.01).slab(MT.dgrey,11.3,18,-.06,-.004,-13,-8.3,0).slab(MT.dgrey,11.4,18,0,4.6,-13.2,-13,0).slab(MT.dgrey,11.4,18,0,4.6,-8.3,-8.1,0).slab(MT.dgrey,18,18.2,0,4.6,-13.2,-8.1,0).slab(MT.dgrey,11.4,18,4.4,4.6,-13,-8.3,0).slab(MT.line,12.2,17.6,4.36,4.39,-11.9,-11.78,0).slab(MT.line,12.2,17.6,4.36,4.39,-9.5,-9.38,0).slab(MT.navy,17.9,17.98,0,1.1,-13,-8.3,0).slab(MT.soff,-11.4,11.4,GY-.03,GY+.27,-6.6,12,.012);
  for(let k=-9.9;k<11;k+=2.2)x.slab(MT.rubber,k-.005,k+.005,GY-.0312,GY-.02,-6.6,12,0);add('ext',x);add('hqr',hqRoom(),{probe:true});
  add('gantry',mk('gantry'));add('mbase',mk('mbase'),{shadow:true});
  for(const k of['PL','PR','DL','DR','K'])add('c1'+k,mk('c1'+k),{shadow:true});
  const lug=()=>{const m=new Mesh();m.box(MT.dsteel,[0,0,.012],[.23,.19,.012],.006).box(MT.steel,[0,0,.085],[.15,.12,.085],.014);for(const a of[-1,1])for(const b of[-1,1])m.cyl(MT.chrome,[a*.195,b*.155,.02],[a*.195,b*.155,.036],.018);return m};for(const k of['DL','DR','K'])add('lug'+k,lug());
  PED.forEach((p,n)=>{const m=mk('deck'+n),R=.40*p.d,c=Math.floor(2*PI*R/.052);for(let k=0;k<c;k++){const a=2*PI*k/c,ca=Math.cos(a),sa=Math.sin(a);m.box(MT.steel,[R*ca,.488,R*sa],[.016,.022,.0125],.003,[ca,0,sa],[0,1,0])}add('deck'+n,m,{shadow:true});add('ring'+n,mk('ring'+n));add('exh'+n,mk('exh'+n),{shadow:true})});await tick(.7);
  add('post',new Mesh().box(MT.steel,[0,.30,0],[.13,.285,.03],.008).box(MT.dsteel,[0,.045,0],[.15,.02,.045],.008));
  for(const r of['A','B']){for(const k of['car','yoke','arm1','arm2','wrist','hand','fingN','fingP'])add(r+k,mk(r+k),{shadow:k!=='car'});add(r+'col',new Mesh().cyl(MT.chrome,[0,0,0],[0,1,0],.30).cyl(MT.steel,[0,0,0],[0,.02,0],.33),{shadow:true});
   const q=S.robots[r==='A'?0:1],c=[Math.cos,Math.sin],E=[L1*Math.cos(q.a1),L1*Math.sin(q.a1)],rt=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)],a=rt(q.pinA,q.a1),b=rt(q.pinB,q.a2);q.L0=Math.hypot(b[0]+E[0]-a[0],b[1]+E[1]-a[1]);const l=q.L0*.6,y=[0,0];
   add(r+'barrel',new Mesh().cyl(MT.navy,[0,0,0],[0,l,0],.05).cyl(MT.steel,[0,l*.92,0],[0,l*1.025,0],.058).cyl(MT.steel,[0,.02*q.L0,0],[0,.07*q.L0,0],.058).cyl(MT.dsteel,[0,0,-.05],[0,0,.05],.0525).cyl(MT.chrome,[0,0,-.06],[0,0,.06],.025));add(r+'rod',new Mesh().cyl(MT.chrome,[0,0,0],[0,1,0],.026));add(r+'pin',new Mesh().cyl(MT.dsteel,[0,0,-.05],[0,0,.05],.0525).cyl(MT.chrome,[0,0,-.06],[0,0,.06],.025));
   const h=new Mesh();for(let i=0;i<3;i++){for(let j=0;j<53;j++)for(let k=0;k<8;k++)h.v(j*.1-2,i,k,0,1,0,[1,0,0],MT.rubber,2);const o=i*424;for(let j=0;j<52;j++)for(let k=0;k<7;k++){const a=o+j*8+k;h.i.push(a,a+1,a+9,a,a+9,a+8)}}add(r+'hose',h,{dyn:true,shadow:true});I[r+'hose'].mesh.r=5}
  const agv=()=>{const m=new Mesh();m.box(MT.dsteel,[0,.115,0],[1.10,.045,.54],.02).box(MT.body,[0,.245,0],[1.19,.105,.605],.05).box(MT.alu,[0,.40,0],[1.23,.05,.63],.028).box(MT.stone,[0,.446,0],[1.12,.006,.53],.003);for(const a of[-1,1]){m.box(MT.blueL,[0,.262,a*.606],[.92,.010,.003],0).box(MT.win,[a*1.19,.25,0],[.004,.045,.26],.002).sph(MT.white,[a*1.06,.46,.50],.030);for(const b of[-1,1])m.cyl(MT.rubber,[a*.82,.10,b*.44],[a*.82,.10,b*.585],.10).cyl(MT.alu,[a*.82,.10,b*.584],[a*.82,.10,b*.592],.055)}return m};const am=e.mesh(agv());AGV.forEach((a,i)=>I['agv'+i]=e.add('agv'+i,am,{shadow:true}));
  for(let i=0;i<5;i++)add('pulse'+i,new Mesh().sph(MT.blueL,[0,0,0],.021));
  for(const d of['doorL','doorR']){add(d,mk(d));add(d+'_glass',mk(d+'_glass'),{glass:true})}add('glass',mk('glass'),{glass:true});await tick(.85);
  this.set(END);e.bake(new Float32Array(buf,S.sky[0],S.sky[1]*7))}
 /* rail robot: wrist position and arm heading are keyed, the carriage follows from them, so the arm plane always contains the target */
 robot(r,k,raise){const I=this.I,fl=r==='A'?-1:1,[wx,wy0,wz,th,lift,pitch,roll,q]=k,wy=wy0+raise,ct=Math.cos(th*D),sn=Math.sin(th*D),rr=(wz-BZ)/sn,bx=wx-rr*ct,sy=SHY-lift,X=[fl*ct,0,fl*sn],Z=[-X[2],0,X[0]],F=M.cols(X,[0,1,0],Z,[bx,sy,BZ]),u=fl*rr,v=wy-sy,d=Math.min(Math.hypot(u,v),L1+L2-.002),a1=Math.atan2(v,u)+fl*Math.acos(cl((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)),E=[L1*Math.cos(a1),L1*Math.sin(a1)],a2=Math.atan2(v-E[1],u-E[0]);
  I[r+'car'].W=M.T(bx,0,BZ);I[r+'yoke'].W=F;const c=I[r+'col'];c.on=lift>.004;c.W=M.mul(M.T(bx,GY-.62-lift,BZ),M.S(1,lift+.07,1));I[r+'arm1'].W=M.mul(F,M.RZ(a1));I[r+'arm2'].W=M.mul(F,M.T(E[0],E[1],0),M.RZ(a2));
  const FR=M.cols(X,[0,1,0],Z,[0,0,0]),ph=-fl*pitch*D,HW=M.mul(M.T(wx,wy,wz),FR,M.RZ(ph),M.inv(FR),M.RY(roll*D));I[r+'wrist'].W=M.mul(F,M.T(u,v,0),M.RZ(ph));I[r+'hand'].W=HW;I[r+'fingN'].W=M.mul(HW,M.T(-q,0,0));I[r+'fingP'].W=M.mul(HW,M.T(q,0,0));
  /* elbow actuator between its two real pins */
  const Q=this.S.robots[r==='A'?0:1],rt=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)],a=rt(Q.pinA,a1),b=V.add([...rt(Q.pinB,a2),0],[E[0],E[1],0]).slice(0,2),dx=b[0]-a[0],dy=b[1]-a[1],ln=Math.hypot(dx,dy),an=Math.atan2(dy,dx)-PI/2;I[r+'barrel'].W=M.mul(F,M.T(a[0],a[1],0),M.RZ(an));I[r+'rod'].W=M.mul(F,M.T(b[0],b[1],0),M.RZ(an+PI),M.S(1,Math.max(.05,ln-Q.L0*.55),1));I[r+'pin'].W=M.mul(F,M.T(b[0],b[1],0));
  this.hose(I[r+'hose'],F,E,[u,v],[Math.sin(ph),-Math.cos(ph)]);this.info=this.info||{};this.info[r]={bx,reach:Math.hypot(u,v),elbowY:sy+E[1],elbowZ:BZ+E[0]*X[2],lift};return HW}
 hose(it,F,E,W,dn){const L=Math.hypot(...E),e2=[E[0]/L,E[1]/L],e1=[e2[1],-e2[0]],WE=[W[0]-E[0],W[1]-E[1]],l2=Math.hypot(...WE),g2=[WE[0]/l2,WE[1]/l2],g1=[g2[1],-g2[0]],out=e1[0]*WE[0]+e1[1]*WE[1]<0?1:-1,sg=g1[0]*E[0]+g1[1]*E[1]>0?1:-1,f=new Float32Array(it.mesh.buf),b8=new Int8Array(it.mesh.buf);
  const bz=(a,b,c,d,n,o)=>{for(let i=o.length?1:0;i<=n;i++){const t=i/n,s=1-t;o.push([0,1,2].map(k=>s*s*s*a[k]+3*s*s*t*b[k]+3*s*t*t*c[k]+t*t*t*d[k]))}};
  for(let i=0;i<3;i++){const z=.30+.06*i,o1=[e1[0]*out*(.20+.05*i),e1[1]*out*(.20+.05*i)],g=[g1[0]*sg*(.12+.04*i),g1[1]*sg*(.12+.04*i)],P=[],A=(ka,ko,zz)=>[E[0]*ka+o1[0]*ko,E[1]*ka+o1[1]*ko,zz],B=(kb,kg,zz)=>[E[0]+WE[0]*kb+g[0]*kg,E[1]+WE[1]*kb+g[1]*kg,zz];
   bz([.10+.05*i,.52,.30],[e1[0]*out*.55,e1[1]*out*.55+.30,z],A(.18,1.5,z),A(.40,.7,z),14,P);bz(A(.40,.7,z),A(.80,.7,z),A(1.16,2,z*.9),B(.26,1,z*.72),20,P);bz(B(.26,1,z*.72),B(.60,1,z*.62),B(.86,1.9,z*.6),[W[0]+dn[0]*.17,W[1]+dn[1]*.17,z*.35],18,P);
   for(let j=0;j<53;j++){const p=P[Math.min(j,P.length-1)],t=V.norm(V.sub(P[Math.min(j+1,P.length-1)],P[Math.max(j-1,0)])),n=V.norm(V.cross(t,Math.abs(t[2])>.9?[0,1,0]:[0,0,1])),m=V.cross(t,n);for(let k=0;k<8;k++){const a=k/7*2*PI,c=Math.cos(a),s=Math.sin(a),o=(i*424+j*8+k),q=[n[0]*c+m[0]*s,n[1]*c+m[1]*s,n[2]*c+m[2]*s];f[o*6]=p[0]+q[0]*.021;f[o*6+1]=p[1]+q[1]*.021;f[o*6+2]=p[2]+q[2]*.021;b8[o*24+12]=q[0]*127;b8[o*24+13]=q[1]*127;b8[o*24+14]=q[2]*127}}}
  const gl=this.e.gl;gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,it.mesh.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,it.mesh.buf);it.W=F}
 carrier(i,t){const a=AGV[i],q=t<a.out[0]?a.in:a.out,s=q[2]+(q[3]-q[2])*ss(q[0],q[1],t);return a.ax?[a.x,0,s]:[s,0,a.z]}
 /* place every part for story time t; clock runs on for idle motion */
 set(t,clock=0){const I=this.I,L=this.live,e=this.e;this.t=t;const H={A:this.robot('A',this.tA(t),L.raise[0]),B:this.robot('B',this.tB(t),L.raise[1])},k=ss(15.2,19.6,t),mon=this.mon=M.mul(M.T(.82*k,0,ZA-3*k),M.RY(20*D*k));
  const held=n=>t>=HOLD[n][0]&&t<HOLD[n][1]?M.mul(H[HOLD[n][2]],G[n].i):null,sp=.42*(1-ss(5.9,6.9,t));
  const seam=bump(t,6.85,.12,.75)+.55*bump(t,14.45,.12,.6),glow=bump(t,14.45,.18,.95);I.mbase.W=mon;I.mbase.E=[1+1.2*glow,0,0,0];I.c1PL.W=M.mul(mon,M.T(-sp,0,0));I.c1PR.W=M.mul(mon,M.T(sp,0,0));
  const lugIn=(a)=>-.32*ss(a,a+.55,t);for(const[n,a]of[['DL',7.9],['DR',7.9],['K',15.3]]){let W=held(n);if(!W)W=n==='K'&&t<HOLD.K[0]?M.T(...V.add(this.carrier(0,t),[0,.15,-.396])):mon;I['c1'+n].W=W;const g=G[n].g,l=I['lug'+n];l.on=t<a+.6;l.W=M.mul(W,M.T(g[0],g[1],.792+lugIn(a)))}
  for(const n of['PL','PR','DL','DR'])I['c1'+n].E=[1,0,0,seam];I.c1K.E=[1,0,glow*1.15,0];
  for(let i=0;i<4;i++){const p=this.carrier(i,t),a=I['agv'+i];a.on=t>AGV[i].in[0]&&t<AGV[i].out[1];a.W=M.T(...p)}
  this.act=[0,1,2].map(i=>ss(36.9+i*.6,38.1+i*.6,t));
  PED.forEach((p,n)=>{const ix=Math.sin(cl((t-(37.4+n*.6))/5)*PI)**2*-26*D,dk=M.mul(M.T(...p.c),M.RY(p.yaw*D+ix+L.tt[n])),en='E'+n,rest=HOLD[en];I['deck'+n].W=dk;I['ring'+n].W=M.mul(M.T(...p.c),M.RY(p.yaw*D));let W=held(en);if(!W)W=t<rest[0]?M.mul(M.T(...V.add(this.carrier(n+1,t),[0,.45,0])),M.RY((n?0:13)*D)):M.mul(dk,M.T(0,.80,0));const x=I['exh'+n];x.W=W;x.on=t>AGV[n+1].in[0];const hv=L.hover===n?.35:0;x.E=[.10+(1+.25*Math.sin(clock*1.7+n)*.4)*this.act[n]*.95+hv,this.act[n],0,0];I['ring'+n].E=[.03+1.25*this.act[n]+hv*2,0,0,0]});
  const po=I.post,pr=ss(37.3,38.4,t);po.on=t>AGV[3].in[0]&&t<38.5;po.W=M.mul(I.exh2.W,M.T(G.E2.g[0],-.68*pr,G.E2.g[2]),M.RY(G.E2.r*D));
  for(let i=0;i<5;i++){const p=I['pulse'+i];p.on=this.act[2]>.5;if(!p.on)continue;const[a,b,l]=ARC[i],A=[HUB[a][0],.098+HUB[a][2],HUB[a][1]],B=[HUB[b][0],.098+HUB[b][2],HUB[b][1]],m=V.add(V.mul(V.add(A,B),.5),[0,l*1.6,0]),s=(clock*.24+i*.37)%1,q=[0,1,2].map(j=>((1-s)**2*A[j]+2*(1-s)*s*m[j]+s*s*B[j])*1.13);p.W=M.mul(I.exh2.W,M.T(...q));p.E=[2.4,0,0,0]}
  const door=L.door!==null?L.door:24*ss(41.0,44.6,t);this.door=door;for(const[n,s]of[['doorL',-1],['doorR',1]]){const W=M.mul(M.T(7.15+s*1.13,0,-19.22),M.RY(-s*door*D));I[n].W=W;I[n+'_glass'].W=W}
  const li=.55+.45*ss(36.8,39.4,t);e.lk.set([li,li,1,1,1,li,1,1,1]);e.lob=.45+.55*ss(40.6,43.6,t);this.H=H}
 cam(t){return{v:this.tC(t)}}
 /* responsive lens: 16:9 gives the exact Render V3 framing; narrow screens step back and open the lens */
 lens(c,asp){const v=c.v,n=ss(1.42,.62,asp),p=[v[0],v[1]+.30*v[9]*n,v[2]],f=V.norm(V.sub([v[3],v[4]-.22*v[9]*n,v[5]],p)),tan=v[6]+((c.tanM||.70)-v[6])*n,q=V.mad(p,f,-v[9]*n);/* narrow screens inside HQ: the room centre is 0.825 m right of the door axis, so the lens shifts to it */const inHq=ss(-18.6,-19.8,p[2]),hq=inHq*n,
   /* HQ, windows narrower than 16:9: keep the width of the view (up to a limit) so the right-wall gallery is not cut off */
   k=1+inHq*(1-n)*(Math.min(Math.max(1.95/asp,1),1.3)-1);
  return{p:q,f,tx:tan*k*asp,ty:tan*k,sx:v[7]*(1-n)-hq*.825/(6.4*tan*asp),sy:v[8]*(1-n)/k+((c.syM||0)-.14)*n}}
}
Object.assign(Stage,{GAL,END,CH,PED,SHOT,HERO,HOLD,G,TA,TB,AGV,track,ss,cl});RU.Stage=Stage;
})();
