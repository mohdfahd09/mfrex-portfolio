/* MFREX C1 Keystone: workshop, eight robots and assembly choreography.
   MFREX RC1 copy: letter positions follow the V5.1 wordmark, and small repeating movements can follow a separate clock (o.wc). Otherwise as frozen in V2.3.
   Everything is a pure function of time t, so Replay, Pause and Maintenance always give the same result. */
(function(){'use strict';
const V=C1V,{add,sub,mul,mad,mix,norm,cross,dot,len}=V,PI=Math.PI,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},win=(t,a,b,r=.45)=>ss(a-r,a,t)*(1-ss(b,b+r,t)),fr=x=>x-Math.floor(x),rnd=i=>fr(Math.sin(i*127.1+311.7)*43758.5453),sin=Math.sin,cos=Math.cos;
/* keyed value: [[t,v],...], eased between keys */
const K=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0]){const f=ss(k[i-1][0],k[i][0],t),a=k[i-1][1],b=k[i][1];return Array.isArray(a)?a.map((v,j)=>v+(b[j]-v)*f):a+(b-a)*f}return k[k.length-1][1]};
const END=32.4,STAGES=[[0,'Workshop initialization'],[4,'Structural pillars installation'],[10.3,'Central bridge assembly'],[17.4,'Blue Keystone installation and activation'],[23.7,'MFREX wordmark completion'],[28.8,'Miniature robot maintenance']];
/* materials: r,g,b,emissive,rough,metal */
const PL=[.60,.62,.65,0,.32,1],GR=[.105,.125,.16,0,.42,.85],DK=[.025,.03,.042,0,.5,.4],ST=[.26,.29,.34,0,.4,1],BL=[.02,.115,.66,.05,.28,.62],EM=(e,c=[.30,.62,1])=>[...c,e,.4,0],WH=e=>[.85,.93,1,e,.4,0];
let E,blueOn=0,WC=0;
/* ---- primitives ---- */
const box=(c,x,y,z,m,k=0)=>E.inst(k,c,x,y,z,m),
 abox=(c,a,b,d,m,k=0)=>E.inst(k,c,[a,0,0],[0,b,0],[0,0,d],m),
 frm=(a,b)=>{const y=norm(sub(b,a)),x=norm(cross(Math.abs(y[1])>.95?[0,0,1]:[0,1,0],y));return[x,y,cross(x,y)]},
 bar=(a,b,w,m,d=w,k=3)=>{const[x,,z]=frm(a,b);E.inst(k,mul(add(a,b),.5),mul(x,w),mul(sub(b,a),.5),mul(z,d),m)},
 cyl=(a,b,r,m)=>bar(a,b,r,m,r,1),sph=(c,r,m)=>E.inst(2,c,[r,0,0],[0,r,0],[0,0,r],m);
function limb(a,b,l1,l2,pole,r,m,mj=DK){let d=sub(b,a),L=len(d);const mx=(l1+l2)*.998;if(L>mx){b=mad(a,d,mx/L);d=sub(b,a);L=mx}const n=norm(d),x=cl((l1*l1-l2*l2+L*L)/(2*L),-l1,l1),h=Math.sqrt(Math.max(0,l1*l1-x*x)),p=norm(mad(pole,n,-dot(pole,n))),j=add(mad(a,n,x),mul(p,h));cyl(a,j,r,m);cyl(j,b,r*.86,m);sph(j,r*1.28,mj);return[b,j]}
/* ---- paths: feet stay planted while the body moves (WP04 rule: no sliding soles) ---- */
class Path{constructor(w,loop){const mk=(w,s0)=>{let s=s0;return w.map((p,i)=>{if(i)s+=Math.hypot(p[1]-w[i-1][1],p[2]-w[i-1][2]);return{t:p[0],x:p[1],z:p[2],s,f:p[3]}})};this.a=mk(w,0);const e=this.a[this.a.length-1];this.S=e.s;if(loop){this.l=mk([[0,e.x,e.z,loop[0][3]??e.f],...loop],e.s);this.T=this.l[this.l.length-1].t;this.D=this.l[this.l.length-1].s-e.s}this.te=e.t}
 seg(l,s){for(let i=1;i<l.length;i++)if(s<=l[i].s&&l[i].s>l[i-1].s){const f=(s-l[i-1].s)/(l[i].s-l[i-1].s);return[l[i-1].x+(l[i].x-l[i-1].x)*f,l[i-1].z+(l[i].z-l[i-1].z)*f,l[i].x-l[i-1].x,l[i].z-l[i-1].z]}const e=l[l.length-1];return[e.x,e.z,0,0]}
 at(s){if(s<=this.S||!this.l||!this.D)return s<0?this.seg(this.a,1e-4):this.seg(this.a,Math.min(s,this.S));return this.seg(this.l,this.S+(s-this.S)%this.D)}
 s(t){let l=this.a,o=0;if(t>this.te&&this.l){const m=t-this.te,n=Math.floor(m/this.T);t=m-n*this.T;l=this.l;o=n*this.D}if(t<=l[0].t)return[l[0].s+o,l[0].f||0,0];for(let i=1;i<l.length;i++)if(t<l[i].t){const f=ss(l[i-1].t,l[i].t,t),a=l[i-1].f||0,b=l[i].f||0;return[l[i-1].s+(l[i].s-l[i-1].s)*f+o,a+(b-a)*ss(.75,1,f),0]}const e=l[l.length-1];return[e.s+o,e.f||0,0]}
 pose(t){const[s,f]=this.s(t),p=this.at(s),v=(this.s(t+.15)[0]-this.s(t-.15)[0])/.3,w=ss(.4,3,v);let a=[sin(f),0,cos(f)];const q1=this.at(s-1.1),q2=this.at(s+1.1),d=[q2[0]-q1[0],0,q2[1]-q1[1]],dl=Math.hypot(d[0],d[2]);if(dl>.05)a=norm(add(mul(a,1-w),mul(d,(w+1e-3)/dl)));return{p:[p[0],0,p[1]],f:a,s,v,w}}
 foot(s,k,stride){const u=s/stride-.5*k,n=Math.floor(u),r=u-n,pl=(n+.5*k+.25)*stride,g=r<.5?0:ss(.5,1,r),q=this.at(Math.max(0,pl+g*stride));return[q[0],q[1],r<.5?0:sin((r-.5)*2*PI)*.75]}}
const G=1.24; /* robot scale: a Technician stands about 11 units beside the 100-unit monument */
/* ---- humanoid Technician: kind A assembly, W welding, P polishing ---- */
function tech(id,kind,path,t,o){const q=path.pose(t),y=o.y||0,f=q.f,up=[0,1,0],sd=[f[2],0,-f[0]],bob=q.w*Math.abs(sin(q.s/(4.2*G)*2*PI))*.18+(1-q.w)*sin(WC*1.7+id*2)*.05,cr=(o.cr||0),ln=(o.ln||0)+q.w*.10,awake=o.awake??1;
 const P=add(add([q.p[0],y,q.p[2]],[0,(4.25-cr+bob)*G,0]),mul(f,-cr*.25*G)),C=add(add(P,[0,(2.05-ln*.6)*G,0]),mul(f,ln*2.1*G)),H=add(add(C,[0,1.95*G,0]),mul(f,(.12+ln*.5)*G)),A=(c,a,b,d)=>add(add(add(c,mul(sd,a*G)),mul(up,b*G)),mul(f,d*G)),bx=(c,a,b,d,m,k)=>box(c,mul(sd,a*G),mul(up,b*G),mul(f,d*G),m,k);
 for(const k of[0,1]){const e=k?1:-1,g=path.foot(q.s,k,4.2*G),lat=.72*e;let ft;const near=Math.hypot(g[0]-q.p[0],g[1]-q.p[2])<3.2*G;ft=near?[g[0]+sd[0]*lat*G,y+(.42+g[2]*q.w)*G,g[1]+sd[2]*lat*G]:A([q.p[0],y+.42*G,q.p[2]],lat,0,0);if(o.ride)ft=A([q.p[0],y+.42*G,q.p[2]],lat*1.25,0,e*.35);
  limb(A(P,.62*e,-.15,0),ft,2.1*G,2.1*G,mad(f,up,.1),.36*G,GR);bx(add(ft,add([0,-.2*G,0],mul(f,.28*G))),.42,.24,.78,DK);bx(A(ft,0,.9,.1),.34,.55,.34,PL)}
 bx(P,.86,.5,.55,GR);bx(A(P,0,.85,0),.55,.45,.42,DK);bx(C,kind==='A'?1.28:1.14,.92,.72,PL);bx(A(C,0,.12,.7),.62,.44,.1,DK);bx(A(C,0,.12,.8),.3,.12,.06,EM(1.6*awake));bx(A(C,0,.05,-.98),.8,.82,.36,kind==='W'?GR:BL);bx(A(C,0,.05,-1.36),.12,.6,.05,EM(.9*awake));
 cyl(A(C,0,.8,0),A(H,0,-.3,0),.26*G,DK);const lk=o.look?norm(sub(o.look,H)):f,hd=norm(add(mul(f,.5),lk)),hs=norm(cross([0,1,0],hd)),hu=cross(hd,hs),h2=(a,b,d)=>add(add(add(H,mul(hs,a*G)),mul(hu,b*G)),mul(hd,d*G)),hb=(c,a,b,d,m,k)=>box(c,mul(hs,a*G),mul(hu,b*G),mul(hd,d*G),m,k);
 hb(H,.72,.66,.74,kind==='W'?GR:PL);hb(h2(0,.05,.62),.6,.4,.2,DK);hb(h2(0,.08,.83),.44,.13,.05,kind==='W'?EM(2.2*awake,[.55,.82,1]):EM(2.0*awake));for(const e of[-1,1])cyl(h2(.66*e,0,0),h2(.86*e,0,0),.3*G,BL);if(kind==='W')hb(h2(0,.62,.35),.66,.1,.5,PL);
 const hands=[];for(const k of[0,1]){const e=k?1:-1,S=A(C,1.42*e,.5,0),sw=sin(q.s/(4.2*G)*2*PI+(k?0:PI))*q.w*1.1,rest=A(S,.25*e,-2.9,.55+sw),T=o.h&&o.h[k],w=o.w===undefined?1:Array.isArray(o.w)?o.w[k]:o.w,tg=T?mix(rest,T,w):rest;sph(S,.55*G,kind==='A'?BL:GR);const[h]=limb(S,tg,1.85*G,1.85*G,add(add(mul(up,-1),mul(sd,.7*e)),mul(f,-.3)),.28*G,GR);sph(h,.36*G,PL);hands.push(h)}
 return{P,C,H,hands,f,sd,q}}
/* ---- tools in contact with the surface ---- */
function polish(h,s,n,t,a){if(a<.02)return;const c=mad(s,n,.16);cyl(mad(c,n,.05),mad(c,n,.42),.78,ST);cyl(c,mad(c,n,.1),.9,[.7,.78,.9,.1,.5,.2]);const[x,,z]=frm(s,add(s,n)),g=WC*16;bar(mad(c,add(mul(x,cos(g)),mul(z,sin(g))),-.8),mad(c,add(mul(x,cos(g)),mul(z,sin(g))),.8),.09,BL,.14);cyl(mad(c,n,.4),h,.2,DK);E.glow(mad(s,n,.3),2.4,[.35,.55,.95,.26*a])}
function torch(h,s,n,a,t,big){const d=norm(sub(s,h)),L=len(sub(s,h)),tip=mad(h,d,Math.max(.4,L-.62));cyl(mad(h,d,-.5),mad(h,d,Math.max(.3,L-.9)),.19,ST);cyl(mad(h,d,Math.max(.3,L-1.0)),tip,.12,PL);if(a<.02)return 0;
 /* gentle shimmer only: brightness never drops below 78%, so there is no strobe */
 const f=(.89+.07*sin(WC*23)+.04*sin(WC*41+1.3))*a,c=mad(s,n,.12);
 E.glow(c,11*big,[.08,.18,.42,.42*f]);E.tint(c,7.5*big,[.16,.38,.95],.62*f);E.tint(c,3.6*big,[.36,.64,1],.9*f);E.glow(c,2.2*big,[.8,.93,1,1.4*f]);E.glow(c,1.0*big,[1,1,1,1.8*f]);
 E.line(tip,c,.34*big,[.9,.97,1,1.5*f]);E.line(mad(c,[1,0,0],-3.4*big),mad(c,[1,0,0],3.4*big),.10*big,[.35*f,.6*f,1*f,.8]);E.line(mad(c,[0,1,0],-2.4*big),mad(c,[0,1,0],2.4*big),.08*big,[.3*f,.52*f,.9*f,.7]);
 E.glow(mad(c,[0,-1.6*big,0],1),3.6*big,[1,.46,.12,.20*f]);return f}
function sparks(t,t0,t1,rate,pos,n,amt,fl,w=.17){const i0=Math.ceil((Math.max(t0,t-1.05)-t0)*rate),i1=Math.floor((Math.min(t,t1)-t0)*rate);for(let i=i0;i<=i1;i++){const b=t0+i/rate,a=t-b,q0=rnd(i*3.1+t0),L=.35+.7*q0*q0;if(a<0||a>L||rnd(i+t0*7)>amt)continue;const p=pos(b),th=rnd(i*1.7+t0)*2*PI,sp=6+15*rnd(i*2.3),v=add(mul(n,4+8*rnd(i*5.1)),[cos(th)*sp*.72,sin(th)*sp*.5+3.5,0]);
 const at=a=>{const q=add(p,add(mul(v,a*(1-.22*a)),[0,-27*a*a,0]));if(q[1]<fl&&q[2]<17)q[1]=fl+Math.abs(q[1]-fl)*.18;return q},k=1-a/L,h=.55+.45*k,e1=at(a),e0=at(Math.max(0,a-.05)),al=Math.min(1,k*2.4);E.streak(e0,e1,w*(.6+.5*k),[1,.40+.34*k,.05+.22*k*k],al);if(k>.45)E.line(mix(e0,e1,.5),e1,w*.5,[.5,.45,.3,.9*al]);if(i%6===0&&k>.35)E.glow(e1,.5,[1,.55,.18,.7*k])}}
function smoke(t,t0,t1,rate,pos,n,amt,sz){const life=2.4,i0=Math.ceil((Math.max(t0,t-life)-t0)*rate),i1=Math.floor((Math.min(t,t1)-t0)*rate);for(let i=i0;i<=i1;i++){const a=t-(t0+i/rate);if(a<0||a>life)continue;const u=a/life,p=pos(t0+i/rate),r=rnd(i*4.7+t0);E.puff(add(p,add(mul(n,1.2+2.2*u),[(r-.5)*3*u+sin(a*1.6+r*6)*.7*u,1+7.5*a*(1-.18*a),0])),(1.3+5.2*u)*sz,[.40+.10*(1-u),.47+.11*(1-u),.58+.14*(1-u)],amt*ss(0,.12,u)*(1-ss(.35,1,u)),i)}}
function scan(src,a,b,al,t){if(al<.02)return;const c=[.05*al,.16*al,.42*al,-.9];for(let i=0;i<5;i++){const p=mix(a,b,i/5),q=mix(a,b,(i+1)/5);const e=E;e.quad(src,src,q,p,[.03*al,.10*al,.28*al,.55],true)}E.line(a,b,.34,[.20*al,.52*al,1*al,1]);E.line(a,b,.95,[.03*al,.11*al,.32*al,1])}
/* ---- inspectors ---- */
function quad(path,t,o){const q=path.pose(t),y=o.y||0,f=q.f,sd=[f[2],0,-f[0]],b=[q.p[0],y+2.35*G+sin(WC*2)*.05,q.p[2]],A=(a,c,d)=>add(add(add(b,mul(sd,a*G)),[0,c*G,0]),mul(f,d*G)),bx=(c,a,h,d,m)=>box(c,mul(sd,a*G),[0,h*G,0],mul(f,d*G),m),e0=o.awake??1;
 bx(A(0,0,0),.72,.42,1.75,PL);bx(A(0,.46,-.25),.4,.16,1.0,BL);bx(A(0,-.42,0),.5,.14,1.2,DK);const n=A(0,.45,1.75),h=add(n,add([0,.65*G,0],mul(f,.45*G)));cyl(A(0,.2,1.5),h,.24,DK);bx(h,.52,.38,.62,GR);bx(add(h,mul(f,.62*G)),.42,.16,.08,EM(2.4*e0));cyl(add(h,[0,.35*G,0]),add(h,[0,.75*G,0]),.2,BL);
 let i=0;for(const d of[1.25,-1.25])for(const e of[-1,1]){const ph=(i===0||i===3)?0:1;i++;const g=path.foot(q.s,ph,2.8*G),dx=g[0]-q.p[0],dz=g[1]-q.p[2],ok=Math.hypot(dx,dz)<2,ft=[q.p[0]+(ok?dx:0)+(sd[0]*.85*e+f[0]*d)*G,y+(.16+(ok?g[2]*.6*q.w:0))*G,q.p[2]+(ok?dz:0)+(sd[2]*.85*e+f[2]*d)*G];limb(A(.72*e,-.1,d),ft,1.28*G,1.28*G,mul(f,d>0?-1:1),.22,GR);sph(ft,.24,DK)}return{h,f,q}}
function drone(p,f,t,on,tilt=0){const sd=[f[2],0,-f[0]],U=norm([sd[0]*tilt,1,sd[2]*tilt]),S=norm(cross(U,f)),g0=1.35,A=(a,b,c)=>add(add(add(p,mul(S,a*g0)),mul(U,b*g0)),mul(f,c*g0));box(p,mul(S,1.0*g0),mul(U,.42*g0),mul(f,1.25*g0),PL);box(A(0,.42,0),mul(S,.6*g0),mul(U,.14*g0),mul(f,.8*g0),BL);sph(A(0,-.45,.75),.5*g0,DK);box(A(0,-.42,1.2),mul(S,.26*g0),mul(U,.12*g0),mul(f,.06*g0),EM(2.6*on));
 for(const a of[-1,1])for(const c of[-1,1]){const m=A(a*1.9,.2,c*1.6);bar(A(a*.7,.1,c*.7),m,.13,GR);cyl(mad(m,U,-.12),mad(m,U,.2),.86*g0,GR);cyl(mad(m,U,.16),mad(m,U,.24),.72*g0,[.3,.36,.46,0,.6,.3]);const g=WC*(on>.3?41:0)+a+c;bar(add(mad(m,U,.3),mul(add(mul(S,cos(g)),mul(f,sin(g))),-.9)),add(mad(m,U,.3),mul(add(mul(S,cos(g)),mul(f,sin(g))),.9)),.07,PL,.03);E.glow(A(a*2.7,.1,c*1.9),.5,[.2,.5,1,.8*on])}}
/* ---- machines ---- */
function tower(x,z,h,lampOn,aim){if(h<1)return;const a=5.4,b=4.6,P=[[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]];for(const[i,j]of P){bar([i,0,j],[i,h,j],.3,GR);abox([i,h+.35,j],.42,.4,.42,BL)}
 const n=5;for(let l=1;l<=n;l++){const y=h*l/n;for(let k=0;k<4;k++){const p=P[k],q=P[(k+1)%4];bar([p[0],y,p[1]],[q[0],y,q[1]],.2,GR)}if(l%2===1||l===n)abox([x,y+.1,z],a,.14,b,DK,3);const o=l%2?1:-1;bar([x-a*o,h*(l-1)/n,z+b],[x+a*o,y,z+b],.13,GR);bar([x-a,h*(l-1)/n,z-b*o],[x-a,y,z+b*o],.13,GR)}
 for(const e of[-.7,.7])bar([x+e+2.6,0,z+b+.35],[x+e+2.6,h,z+b+.35],.12,ST);const r=Math.floor(h/2.4);for(let i=1;i<r;i++)bar([x+1.9,i*2.4,z+b+.35],[x+3.3,i*2.4,z+b+.35],.08,ST);
 for(const e of[-2.6,2.6]){const c=[x+e,h+2.6,z+2],d=norm(sub(aim,c)),s=norm(cross([0,1,0],d)),u=cross(d,s);bar([x+e,h,z+2],c,.14,GR);box(c,mul(s,1.7),mul(u,1.05),mul(d,.35),DK);box(mad(c,d,.36),mul(s,1.45),mul(u,.82),mul(d,.05),WH(2.6*lampOn));if(lampOn>.02){E.glow(mad(c,d,.6),4.2,[.42,.6,.95,.42*lampOn])}}}
function gantry(y,z,tr){if(y>158)return;for(const dz of[-2.1,2.1]){abox([0,y,z+dz],330,.85,.55,GR,3);abox([0,y+1.0,z+dz],330,.14,.85,ST,3)}for(let x=-168;x<=168;x+=12){bar([x,y-.5,z-2.1],[x+6,y-.5,z+2.1],.16,ST);bar([x+6,y-.5,z+2.1],[x+12,y-.5,z-2.1],.16,ST)}
 for(const c of tr){if(Math.abs(c.x)>178)continue;abox([c.x,y+.2,z],4.2,1.7,3.4,PL);abox([c.x,y+1.6,z],3,.7,2.4,BL);abox([c.x,y-.1,z+3.45],1.5,.35,.08,EM(1.4));for(const e of[-1,1])cyl([c.x+e*2.7,y-1.5,z-2.6],[c.x+e*2.7,y-1.5,z+2.6],.75,DK);
}}
function gondola(x,y,z,on=1){if(y>150)return;const a=6.4,b=2.3;abox([x,y-.35,z],a,.3,b,GR);abox([x,y-.35,z+b+.05],a*.96,.1,.05,EM(.75*on));for(const i of[-a,a]){for(const j of[-b,b])bar([x+i,y-.3,z+j],[x+i,y+3.5,z+j],.14,PL);bar([x+i,y+3.5,z-b],[x+i,y+3.5,z+b],.14,PL);bar([x+i,y+1.7,z-b],[x+i,y+1.7,z+b],.09,ST);abox([x+i,y+3.9,z],.55,.5,.7,BL);bar([x+i,y+4.2,z],[x+i,190,z],.30,[.40,.43,.47,0,2,y],.30,1)}for(const h of[1.7,3.5])bar([x-a,y+h,z+b],[x+a,y+h,z+b],h>2?.14:.09,h>2?PL:ST);abox([x+a-1.5,y+.55,z+.9],.8,.5,.55,BL)}
function lift(x,z,h){if(h<.4)return;const n=Math.max(1,Math.round(h/6)),a=5,b=4.4;abox([x,.3,z],a,.3,b,GR);for(const j of[-b,b])for(let i=0;i<n;i++){const y0=.5+(h-1)*i/n,y1=.5+(h-1)*(i+1)/n,c=Math.sqrt(Math.max(1,81-(y1-y0)**2))/2;bar([x-c,y0,z+j],[x+c,y1,z+j],.24,PL);bar([x+c,y0,z+j],[x-c,y1,z+j],.24,GR);sph([x,(y0+y1)/2,z+j],.34,BL)}abox([x,h-.25,z],a+.5,.28,b+.5,GR);for(const i of[-a,a])for(const j of[-b,b])bar([x+i,h,z+j],[x+i,h+3.2,z+j],.13,PL);for(const j of[-b,b])bar([x-a,h+3.2,z+j],[x+a,h+3.2,z+j],.13,PL);bar([x+a,h+3.2,z-b],[x+a,h+3.2,z+b],.13,PL)}
function arm(x,side,T,on,t){if(Math.abs(x)>172)return;const z=10,b=[x,2.6,z];abox([x,.75,z],4,.6,3.2,GR);for(const i of[-3,3])for(const j of[-3.2,3.2])cyl([x+i,.6,z+j-.3],[x+i,.6,z+j+.3],.6,DK);cyl([x,1.2,z],[x,4.2,z],2.4,PL);cyl([x,2.5,z],[x,2.9,z],2.46,EM(.9*on));const S=[x,5.6,z];sph(S,2.1,GR);
 const d0=sub(T,S),l1=21,l2=21,L=Math.min(len(d0),l1+l2-.3),n=norm(d0),X=L/2,h=Math.sqrt(l1*l1-X*X),pole=norm(mad([side*.35,1,.35],n,-dot([side*.35,1,.35],n))),J=add(mad(S,n,X),mul(pole,h)),W=mad(S,n,L);
 for(const[p,q,w]of[[S,J,1.35],[J,W,1.0]]){const[a,,c]=frm(p,q);box(mul(add(p,q),.5),mul(a,w),mul(sub(q,p),.46),mul(c,w*.8),PL);box(add(mul(add(p,q),.5),mul(c,w*.82)),mul(a,w*.35),mul(sub(q,p),.32),mul(c,.08),DK)}
 for(const[p,r]of[[S,1.5],[J,1.35],[W,.95]]){cyl(mad(p,[0,0,1],-r*1.15),mad(p,[0,0,1],r*1.15),r,GR);cyl(mad(p,[0,0,1],r*1.12),mad(p,[0,0,1],r*1.2),r*.72,EM(1.0*on))}
 cyl(W,add(W,[0,0,-2.2]),.6,DK);abox(add(W,[0,0,-2.5]),2.3,2.3,.3,GR);for(const i of[-1.4,1.4])for(const j of[-1.4,1.4])cyl(add(W,[i,j,-2.6]),add(W,[i,j,-3.2]),.62,DK)}
/* ---- R06 lifting gear. F maps a module's home coordinates to where it is now, so every part follows its load ---- */
const HK=[.50,.53,.58,0,.30,1],SHK=[.62,.65,.70,0,.26,1],WR=y=>[.40,.43,.47,0,2,y],rope=(a,b,w)=>bar(a,b,w,WR(b[1]),w,1);
const FR=(dx,dy,dz,q=0,px=0,py=0)=>{const c=cos(q),n=sin(q);return{at:(x,y,z)=>[c*(x-px)-n*(y-py)+px+dx,n*(x-px)+c*(y-py)+py+dy,z+dz],X:[c,n,0],Y:[-n,c,0]}};
const fbox=(F,x,y,z,a,b,d,m,k=0)=>box(F.at(x,y,z),mul(F.X,a),mul(F.Y,b),[0,0,d],m,k);
/* bow shackle: threaded pin with nut, and a bow that carries the rope eye. v=1 bow up, v=-1 bow down; side turns it across the beam */
function shackle(F,x,y,z,q,v,side){const p=(a,b)=>F.at(x+(side?0:a*q),y+v*b*q,z+(side?a*q:0)),B=[[-.46,0],[-.56,.45],[-.38,.86],[0,1.03],[.38,.86],[.56,.45],[.46,0]].map(a=>p(a[0],a[1]));cyl(p(-.7,0),p(.7,0),.17*q,HK);cyl(p(.56,0),p(.78,0),.27*q,DK);cyl(p(-.8,0),p(-.62,0),.25*q,HK);for(let i=0;i<6;i++){cyl(B[i],B[i+1],.145*q,SHK);sph(B[i],.15*q,SHK)}}
/* forged hook with collar and sprung safety latch; y is where the load sits in the bowl */
function hook(F,x,y,z,q){const p=(a,b)=>F.at(x+a*q,y+b*q,z),n=10,A=[];for(let i=0;i<=n;i++){const a=(72-262*i/n)*PI/180;A.push([.80*cos(a),.64+.80*sin(a),.21+.09*sin(PI*Math.min(1,i/n*1.25))-.08*Math.max(0,i/n-.7)/.3])}A.push([-1.0,1.0,.11]);cyl(p(0,2.5),p(.06,1.7),.23*q,HK);cyl(p(.06,1.7),p(A[0][0],A[0][1]),.23*q,HK);sph(p(.06,1.7),.24*q,HK);
 for(let i=0;i<A.length-1;i++){cyl(p(A[i][0],A[i][1]),p(A[i+1][0],A[i+1][1]),(A[i][2]+A[i+1][2])/2*q,HK);sph(p(A[i][0],A[i][1]),A[i][2]*q,HK)}sph(p(-1.0,1.0),.12*q,HK);
 bar(p(.02,1.72),p(-.88,.96),.10*q,BL,.17*q);cyl(F.at(x+.02*q,y+1.72*q,z-.3*q),F.at(x+.02*q,y+1.72*q,z+.3*q),.12*q,SHK);cyl(p(0,2.2),p(0,2.62),.36*q,SHK)}
/* hook block: two cheek plates, sheave and axle. Returns the two rope points */
function block(F,x,y,z,q){fbox(F,x,y+.12*q,z,.5*q,.2*q,.42*q,DK);cyl(F.at(x,y+.98*q,z-.3*q),F.at(x,y+.98*q,z+.3*q),.84*q,SHK);for(const e of[-1,1]){fbox(F,x,y+.92*q,z+e*.42*q,.98*q,.8*q,.11*q,BL);cyl(F.at(x,y+.98*q,z+e*.5*q),F.at(x,y+.98*q,z+e*.62*q),.3*q,SHK)}return[-1,1].map(e=>F.at(x+e*.82*q,y+1.15*q,z))}
const tail=(F,x,y,z,q)=>{hook(F,x,y,z,q);return block(F,x,y+2.55*q,z,q)};
/* complete set: lifting lugs, shackles, wire-rope slings with ferrules, spreader beam, centre shackle, hook and block */
function rig(F,lugs,cx,yb,zc,w,q,rw){fbox(F,cx,yb,zc,w+1*q,.42*q,.13*q,GR,3);for(const e of[-1,1]){fbox(F,cx,yb+e*.44*q,zc,w+1.1*q,.10*q,.46*q,ST,3);fbox(F,cx+e*(w+1.1*q),yb,zc,.17*q,.58*q,.54*q,BL)}fbox(F,cx,yb,zc+.17*q,Math.min(w*.4,2.6*q),.17*q,.05*q,EM(.8),3);
 for(const[lx,ly,lz,wd]of lugs){if(wd)fbox(F,lx,ly-.5*q,lz,.6*q,.55*q,.5*q,GR);fbox(F,lx,ly+.08*q,lz,.72*q,.10*q,.52*q,HK);fbox(F,lx,ly+.42*q,lz,.36*q,.42*q,.13*q,HK);shackle(F,lx,ly+.55*q,lz,q,1);fbox(F,lx,yb-.66*q,zc,.32*q,.36*q,.13*q,HK);shackle(F,lx,yb-.78*q,zc,q,-1);
  const a=F.at(lx,yb-1.68*q,zc),b=F.at(lx,ly+1.46*q,lz),L=len(sub(b,a));rope(a,b,rw);const f=Math.min(.7*q/L,.3);cyl(mix(a,b,f*.35),mix(a,b,f*1.25),rw*1.5,SHK);cyl(mix(b,a,f*.35),mix(b,a,f*1.25),rw*1.5,SHK)}
 fbox(F,cx,yb+.72*q,zc,.44*q,.42*q,.14*q,HK);shackle(F,cx,yb+.88*q,zc,q*1.25,1,true);return tail(F,cx,yb+2.02*q,zc,q)}
function falls(T,A,w,dx){for(const i of[0,1])rope([T[0]+(i?dx:-dx),T[1],T[2]],A[i],w)}
/* small jib crane on the foundation edge, with an extending head */
function jib(x,tz){if(Math.abs(x)>172)return;abox([x,.5,12.5],2.4,.5,3.2,GR);abox([x,1.6,10.6],1.9,.8,1.3,BL);cyl([x,1,12.6],[x,11.6,12.6],.6,PL);bar([x,11.8,10.6],[x,12.1,tz+.9],.42,PL,.6);for(const e of[-1.25,1.25])bar([x+e,4.2,12.4],[x+e*.6,11.6,15.6],.2,ST);for(const e of[-1,1]){abox([x+e*.62,11.7,tz],.1,.85,.8,GR);cyl([x+e*1.5,.45,10],[x+e*1.5,.45,15],.5,DK)}cyl([x-.55,11.6,tz],[x+.55,11.6,tz],.7,SHK)}
function cart(p,f){const s=[f[2],0,-f[0]],A=(a,b,c)=>add(add(add(p,mul(s,a)),[0,b,0]),mul(f,c));box(A(0,1.1,0),mul(s,1.3),[0,.18,0],mul(f,1.8),GR);box(A(0,1.9,.4),mul(s,1.0),[0,.6,0],mul(f,1.0),BL);box(A(0,2.6,.4),mul(s,.3),[0,.12,0],mul(f,.6),PL);for(const a of[-1,1]){for(const c of[-1.3,1.3])cyl(A(a*1.2-.12,.42,c),A(a*1.2+.12,.42,c),.42,DK);bar(A(a,1.2,-1.6),A(a,3.6,-2.2),.1,PL)}bar(A(-1,3.6,-2.2),A(1,3.6,-2.2),.12,PL)}

/* ---- routes: [t,x,z,facing]; loop times are relative ---- */
const N=PI,PA={
A1:new Path([[0,-58,9,1.2],[1.6,-58,9,1.2],[4.6,-29,5.6,N],[17.6,-29,5.6,N],[19.4,-21.5,12,1.2],[22.9,-21.5,12,1.2],[24.2,-41.5,11,-1.35],[25.1,-41.5,11,-1.35],[25.9,-16,11,-1.35],[26.2,-16,11,-1.35],[26.9,5.6,11,-1.35],[28.2,5.6,11,-1.35],[END,-24,9.5,-1.4]],[[2.6,-32,9.5,N],[7.4,-32,9.5,N],[11.2,-8,9.5,N],[17,-8,9.5,N],[19.6,-24,9.5,-1.4]]),
A2:new Path([[0,60,9,-1.2],[2,60,9,-1.2],[5,29,5.6,N],[17.6,29,5.6,N],[19.4,21.5,12,-1.2],[22.9,21.5,12,-1.2],[24.3,53,11,-1.35],[25.4,53,11,-1.35],[26.2,28.6,11,-1.35],[28.3,28.6,11,-1.35],[END,35,10,N]],[[7,35,10,N],[9.6,17,10.5,0],[15,17,10.5,0],[18.5,35,10,N],[23,35,10,N]]),
W1:new Path([[0,-40,5.4,N],[14.1,-40,5.4,N],[15,-30.5,5.4,N],[17.5,-30.5,5.4,N],[18.4,-38,5.4,N],[21,-38,5.4,N],[21.6,-41,10,N],[24.6,-58,7,.5],[29.2,-58,7,.5],[END,-49,4.4,N]],[[30,-49,4.4,N]]),
W2:new Path([[0,40,5.4,N],[14.1,40,5.4,N],[15,20.2,5.4,N],[17.5,20.2,5.4,N],[18.4,38,5.4,N],[21,38,5.4,N],[21.6,41,10,N],[24.4,56,8,-.6],[29.5,56,8,-.6],[END,42,4.4,N]],[[30,42,4.4,N]]),
P1:new Path([[0,-70,8,1.2],[7.8,-70,8,1.2],[11,-42,4.4,N],[14.4,-42,4.4,N],[18,-60,8,1.2],[22.8,-60,8,1.2],[25.0,-7.5,4.4,N],[27.0,-7.5,4.4,N],[29,-33,9.8,N],[29.8,-35,5.4,N],[END,-35,5.4,N]],[[30,-35,5.4,N]]),
P2:new Path([[0,71,8,-1.2],[9.4,71,8,-1.2],[11.6,42,4.4,N],[14.4,42,4.4,N],[18,62,8,-1.2],[23.2,62,8,-1.2],[25.3,7.5,4.4,N],[27.2,7.5,4.4,N],[29.6,62,7,-1.2],[30.6,60.5,-10,-1.57],[END,56.4,-11,-1.57]],[[30,56.4,-11,-1.57]]),
S1:new Path([[0,-84,12,1.57],[.9,-84,12,1.57],[4.4,2,12.6,N],[9.5,2,12.6,N],[13.4,70,12,-1.4],[21.8,70,12,-1.4],[23.2,42,9.5,N],[24,40,5.4,N],[28.6,34,5.4,N],[29.8,33,-7,N],[END,40,-11,1.57]],[[3,47,-11,1.57],[7,47,-11,1.57],[12,29.5,-11,-1.57],[17,29.5,-11,-1.57],[20,40,-11,1.57]])};
const GL=t=>t<=END?K(t,[[10.4,.7],[14.6,91],[15.1,91],[17.4,66.5],[20.9,.7],[29.9,.7],[END,34]]):34+26*(.5-.5*cos((t-END)*2*PI/38)),GLx=t=>K(t,[[14.3,-40],[15,-31],[17.6,-31],[18.6,-38],[28,-38],[29,-35]]);
const GRy=t=>K(t,[[10.4,.7],[14.6,91],[15.1,91],[17.4,66.5],[20.9,.7],[24.2,.7],[28.4,100],[29.9,100],[32,170]]),GRx=t=>K(t,[[14.3,40],[15,20.6],[17.6,20.6],[18.6,38],[24.2,38],[27,34]]);
const torchY=t=>K(t,[[15.1,99],[17.35,72.4]]),dr=[[0,[84,1.2,-2]],[1.7,[84,1.2,-2]],[3,[60,26,9]],[5.2,[4,30,16]],[7.4,[-14,60,18]],[8.6,[-34,66,20]],[9.8,[34,70,20]],[11,[62,88,14]],[14.4,[62,96,14]],[17.2,[0,112,26]],[18.4,[56,72,18]],[21.8,[46,58,22]],[22.6,[10,44,27]],[23.6,[-4,14,27]],[24.6,[-66,18,30]],[27.7,[-62,-4,36]],[28.4,[-44,-16,36]],[29.8,[46,-16,36]],[31,[30,20,30]],[END,[12,46,22]]],
 drL=[[0,[12,46,22]],[4,[-10,18,22]],[8,[12,18,22]],[12,[-52,-8,34]],[18,[52,-10,34]],[23,[66,52,16]],[28,[30,84,18]],[32,[12,46,22]]];
const LET=[['wM',23.9,25.3,0,-45.23],['wF',25.0,26.3,0,-21.1],['wR',26.0,27.2,0,-3.1],['wX',24.2,25.6,1,45.36],['wE1',25.4,26.7,1,22.45],['wE3',25.4,26.7,1,22.45],['wE2',27.0,28.1,1,22.45]];
const LY={wM:[[23.9,-118],[25.3,0]],wX:[[24.2,-118],[25.6,0]],wF:[[25,-118],[25.5,-96],[26.3,0]],wR:[[26,-118],[26.45,-96],[27.2,0]],wE1:[[25.4,-118],[25.9,-96],[26.7,0]],wE3:[[25.4,-118],[25.9,-96],[26.7,0]],wE2:[[27,-118],[27.9,0]]},LZ=(k,t)=>k==='wE2'?K(t,[[27.87,4.6],[28.09,0]]):0;
/* [letter, hook drop from/to, lug half-spread, rig depth, crane] */
const LIFT=[['wM',23.45,23.85,9.1,18.8,0],['wF',25.5,25.74,6.4,18.8,0],['wR',26.45,26.68,4.9,18.8,0],['wX',23.75,24.12,8.35,21.5,1],['wE1',25.88,26.1,4,21.5,1],['wE2',26.76,27.02,6.2,21.5,1]];
const mat=(x,y,z,r=0,px=0,py=0)=>{const c=cos(r),s=sin(r);return[c,s,0,0,-s,c,0,0,0,0,1,0,px-c*px+s*py+x,py-s*px-c*py+y,z,1]};
const VW=[[0,[1440,850,1.02]],[1.4,[1440,860,1.04]],[4,[1420,900,1.12]],[7.2,[1430,790,1.0]],[10,[1450,780,1.0]],[13.6,[1450,640,1.12]],[15,[1430,540,1.44]],[17.2,[1430,640,1.44]],[19.8,[1410,770,1.08]],[21.6,[1410,850,1.34]],[23.4,[1420,880,1.30]],[25,[1360,1270,1.36]],[27.4,[1400,1280,1.36]],[29,[1430,1000,1.08]],[END-.4,[1440,900,1]]];

window.C1Scene={END,STAGES,
view(t){return K(t,VW)},
frame(e,t,o){E=e;WC=o.wc??t;e.begin();const m=t-END,done=t>=END,st=o.still,L=[],awake=K(t,[[.3,.10],[1.3,1]]),lampK=ss(1.1,2.6,t)*(1-ss(28.6,30.4,t));
 /* --- light and plates --- */
 const ex=K(t,[[0,.30],[1.2,.36],[3.2,.80],[7,.88],[21.4,.80],[22.6,.70],[23.6,.92],[29,.96],[31.4,1]]),S={mix:[0,0,1,0],all:ss(30.2,31.6,t),lt:[0,0,0,0,0],gl:[0,0,0,WC],ex:[ex,1440,1000,3000],sw:[0,0],locked:[],moving:[],be:.30+.72*ex,fx:!o.low,A:'S0',B:'S1'};S.ex[0]=ex;
 const lock=[7.6,9.4,14.5,17.35,22.3];let f=t<lock[0]?0:0;if(t<9.4){S.A='S0';S.B='S1';S.mix[0]=ss(7.6,8.0,t)}else if(t<14.5){S.A='S1';S.B='S2';S.mix[0]=ss(9.4,9.8,t)}else if(t<15.05){S.A='S2';S.B='S3';S.mix[0]=ss(14.5,14.9,t)}
 else if(t<17.7){S.A='S3';S.B='S4';const y=C1project([26,torchY(t)+1.2,0])[1];S.mix=[0,y,26,1];if(t>17.35)S.mix=[1,0,1,0]}else if(t<22.75){S.A='S4';S.B='S5';S.mix[0]=ss(22.3,22.65,t)}else{S.A='S5';S.B='S6';const y=C1project([0,K(t,[[22.75,-4],[23.65,60]]),0])[1];S.mix=[0,y,50,2];if(t>23.7)S.mix=[1,0,1,0]}
 const M=S.moving,mv=(k,tx,l0,fn)=>{if(t<l0){const g=fn(t);if(Math.abs(g[0])<205&&g[1]>-150)M.push({k,t:tx,M:mat(...g),e:ex*(g[7]||1),a:1})}else{if(t<l0+.8)M.push({k,t:tx,M:mat(0,0,0),e:ex,a:t<l0+.45?1:1-ss(l0+.45,l0+.8,t)});S.locked.push(k)}};
 const swing=(t,a,b,A)=>A*Math.exp(-Math.max(0,t-b)*2.2)*sin((t-a)*3.1)*ss(a,a+.6,t),lx=K(t,[[3.9,-215],[6.7,0]]),ly=K(t,[[6.7,7],[7.55,0]]),rx=K(t,[[5.7,215],[8.5,0]]),ry=K(t,[[8.5,7],[9.35,0]]),bx=K(t,[[10.5,232],[13.2,0]]),bz=K(t,[[13.3,38],[14.4,0]]),kx=K(t,[[17.5,-232],[20.1,0]]),ky=K(t,[[20.1,14],[20.95,0]]),kz=K(t,[[21.15,34],[22.25,0]]),sl=t<6.9?swing(t,3.9,6.7,.022):0,sr=t<8.7?swing(t,5.7,8.5,-.022):0,sb=t<13.3?swing(t,10.5,13.2,-.022):0,sk=t<20.4?swing(t,17.5,20.1,.026):0;
 mv('L','S1',7.6,()=>[lx,ly,0,sl,-38,110]);mv('R','R',9.4,()=>[rx,ry,0,sr,38,110]);mv('B','B',14.5,()=>[bx,0,bz,sb,0,112]);mv('K','K',22.3,()=>[kx,ky,kz,sk,0,70]);
 for(const[k,a,b,,cx]of LET){if(t<b)M.push({k,t:'S7',M:mat(0,K(t,LY[k]),LZ(k,t)),e:ex*(k==='wE2'?.75:.95),a:t<a?0:1});else if(t<b+.7)M.push({k,t:'S7',M:mat(0,0,0),e:ex,a:t<b+.35?1:1-ss(b+.35,b+.7,t)})}for(let i=M.length-1;i>=0;i--)if(M[i].a<=0)M.splice(i,1);
 const lt=b=>ss(b,b+.35,t);S.lt=[lt(25.3),lt(26.3),lt(27.2),Math.min(lt(26.7),1)*(t<28.1?.0:1)||0,lt(25.6)];if(t>=26.7&&t<28.1)S.lt[3]=0;S.lt[3]=ss(28.1,28.45,t);
 if(t>=26.7&&t<28.5)for(const k of['wE1','wE3','wX'])if(!M.some(q=>q.k===k))M.push({k,t:'S7',M:mat(0,0,0),e:ex,a:1});
 S.ris=.55*win(t,28.0,28.9,.5);
 /* --- R01 holographic blueprint: every component is the real module mesh, and fades as its physical part arrives --- */
 {const gone={L:[6.2,7.45],R:[8.0,9.25],B:[13.3,14.35],K:[21.15,22.15]},on=o.idle?1:t<.9?1-.94*ss(.15,.8,t):1,br=o.idle||t<4?.92+.08*sin(o.rt*1.5):1,top=o.idle||t<.9?130:K(t,[[1,-40],[3.5,108]]),fr0=o.idle||t<1||t>3.7?0:1,sy=st?-99:o.idle?-44+((o.rt*24)%170):-44+((WC*30)%170);S.holo=[];
  for(const k in gone)S.holo.push({k,a:on*br*(1-ss(gone[k][0],gone[k][1],t)),y:top,s:sy,f:fr0,b:0});for(const[k,a,b]of LET)S.holo.push({k,a:.62*on*br*(1-ss(b-.75,b-.05,t)),y:top,s:sy,f:fr0,b:-40});
  if(t>=28.2)S.holo.length=0;const ga=S.holo.length?Math.max(...S.holo.slice(0,4).map(h=>h.a)):0;if(ga>.02){for(const x of[-38,0,38]){const k=x<0?'L':x>0?'R':'K',a=S.holo.find(h=>h.k===k).a*(top<0?.3:1);if(a>.02)e.glow([x,.4,-8],13,[.03,.10,.34,.55*a])}}}
 /* --- gantry crane: same trolley moves as before, now with a full lifting set on each load --- */
 const gy=K(t,[[.7,176],[2.8,123],[28.4,123],[30.6,180]]),gz=K(t,[[9.9,-12],[10.5,26],[13.3,26],[14.4,-12],[15.3,-12],[16.8,28],[21,28]]),tr=[],rigs=[];
 const hoist=(t0,t1,rel,tf,cx,lugs,q,sl,zc,up,out)=>{if(t<t0||t>t1)return;const on=t<rel,ox=on?0:K(t,out),x=(on?tf[0]:ox)+cx;if(Math.abs(x)>178)return;tr.push({x});const F=on?FR(...tf):FR(ox,K(t,up),gz-zc),A=rig(F,lugs,cx,lugs[0][1]+3.13*q+sl,zc,Math.abs(lugs[1][0]-lugs[0][0])/2,q,.23*Math.sqrt(q)+.03);falls([x,gy-1.5,gz],A,.34,2)};
 hoist(3.9,12,7.7,[lx,ly,0,sl,-38,110],-38,[[-45.5,100,-12],[-30.5,100,-12]],1.3,.8,-12,[[7.7,0],[8.4,6.6]],[[8.4,0],[11,-177]]);
 hoist(5.7,12,9.45,[rx,ry,0,sr,38,110],38,[[30.5,100,-12],[45.5,100,-12]],1.3,.8,-12,[[9.45,0],[10,6.6]],[[9.9,0],[11.2,152]]);
 hoist(10.45,17.2,14.55,[bx,0,bz,sb,0,112],0,[[-22,96.6,-12,1],[22,96.6,-12,1]],1.6,2.6,-12,[[14.55,0],[15,5]],[[14.9,0],[16.9,215]]);
 hoist(17.2,24,21,[kx,ky,34,sk,0,70],0,[[-12.6,46.7,-6,1],[12.6,46.7,-6,1]],1.6,4.2,-6,[[21,0],[21.7,40]],[[21.6,0],[23.6,-215]]);
 gantry(gy,gz,tr);
 /* --- scaffolds, platforms, arms, jib cranes --- */
 const th=K(t,[[.9,0],[3.4,86],[28.8,86],[31,0]]);tower(-70,-40,th,lampK,[-10,40,0]);tower(76,-40,th,lampK,[10,40,0]);
 const gl=GL(t),glx=GLx(t),gr=GRy(t),grx=GRx(t);gondola(glx,gl,5.2);gondola(grx,gr,5.2);
 const lh=K(t,[[29.4,.0],[30.4,.9],[31,.9],[END+2.6,25]]);if(t>29.4)lift(59,-11,lh);
 const ax=K(t,[[17.9,190],[20,43],[22.7,43],[25.2,190]]),ag=ss(20.3,21,t)*(1-ss(22.35,22.9,t));for(const s of[-1,1])arm(ax*s,s,mix([ax*s-s*9,33,13],[s*10.5+(t<21?kx:0),24+ky,kz+.3+3.2],ag),1,t);
 if(t>22.6&&t<30.4){const JX=[K(t,[[22.6,-190],[23.8,-45.23],[25.32,-45.23],[25.8,-21.1],[26.3,-21.1],[26.72,-3.1],[27.4,-3.1],[29.6,-190]]),K(t,[[22.8,190],[24.1,45.36],[25.6,45.36],[26.16,22.45],[28.2,22.45],[30.2,190]])],q=.86;
  for(const c of[0,1]){const x=JX[c],mine=LIFT.filter(l=>l[5]===c);if(Math.abs(x)>172)continue;let tz=c?K(t,[[25.7,21.5],[26.05,21.5],[26.75,21.5],[27,26.1],[27.87,26.1],[28.09,21.5],[28.6,18.8]]):18.8,busy=false,last=null;
   for(const l of mine){const[k,d0,d1,hw,zc]=l,b=LET.find(a=>a[0]===k)[2],cx=LET.find(a=>a[0]===k)[4],y0=k==='wE2'?-22.86:-13.5,yb=y0+3.2*q+1.1,lz=zc>20?20.2:18.8,lugs=[[cx-hw,y0,lz],[cx+hw,y0,lz]];
    if(t>=d0&&t<d1){busy=true;const f=ss(d0,d1,t),F=FR(0,0,0),A=tail(F,x,6.2-100*f,tz+2.6*sin(PI*f),q);falls([x,11.5,tz],A,.24,.42)}
    else if(t>=d1&&t<b+.04){busy=true;const F=FR(0,K(t,LY[k]),LZ(k,t));if(k==='wE1')lugs.push([cx-6.7,-32.2,20.2],[cx+6.7,-32.2,20.2]);if(k==='wX')lugs.push([cx,-26.4,21]);const A=rig(F,lugs,cx,yb,zc,9.9,q,.23);falls([x,11.5,tz],A,.24,.42)}
    else if(t>=b+.04)last=[k,b,cx,y0,yb,zc,lugs]}
   if(last){/* released set rises clear of the letter, then parks under the boom */const[k,b,cx,y0,yb,zc,lugs]=last,u=t-b-.04,park=.7-y0,dy=K(u,[[0,0],[.42,park]]),dz=K(u,[[.38,0],[.62,14.9-zc]]),dx=(x-cx)*ss(.02,.3,u),F=FR(dx,dy,dz);if(k==='wE1'){const g=ss(0,.36,u);lugs.push([cx-6.7,-32.2+18.7*g,20.2],[cx+6.7,-32.2+18.7*g,20.2])}if(k==='wX')lugs.push([cx,-26.4+12.9*ss(0,.36,u),21]);const A=rig(F,lugs,cx,yb,zc,9.9,q,.23);falls([x,11.5,K(u,[[.3,tz],[.62,14.9]])],A,.24,.42)}
   if(!busy&&(!last||t-last[1]>.3)){const A=tail(FR(0,0,0),x,6.2,tz,q);falls([x,11.5,tz],A,.24,.42)}
   jib(x,tz)}}
 /* --- robots --- */
 S.wy=C1project([26,torchY(t),0])[1]-C1project([26,85,0])[1];const wp=torchY(t),wa=win(t,15.15,17.3,.08),face=[0,0,1],lp=[];
 const tc=(a,x)=>a.map(v=>v+x);
 {const g=win(t,5.9,7.7),g2=win(t,20.1,22.5),lc=win(t,24,28,.3),q=PA.A1.pose(t).p,mm=done?m%19.6:0,ins=done?win(mm,3.4,6.8,.6)+win(mm,12,16.2,.6):0,ca=done?1:ss(30.4,31.6,t),px=q[0];let h=[[px+1.6,9.1+ly*.2,.5],[px-1.6,9.1+ly*.2,.5]],w=g;if(g2>.01){h=[[Math.min(-17,px+3),7.6,Math.max(kz-4,8)],[Math.min(-17,px+3),6.4,Math.max(kz-10,8)]];w=g2}else if(lc>.01){h=[[px-3,4.4,11],[px-3,4.4,12]];w=lc}
  const pz=PA.A1.pose(t),cp=add(pz.p,mul(pz.f,3.6));const work=ins>.02;if(work&&!st){const u=mm<9?[px,6.6+sin(t*1.3)*1.2,.4]:[px+2,6+sin(t*1.1)*1.4,.4];h=[null,add(u,[0,0,1.2])];w=[0,ins];lp.push(u)}
  const r=tech(1,'A',PA.A1,t,{awake,h:h[0]||h[1]?h:null,w,look:g>.1||(t>9&&t<17)?[px*.4,80,0]:t>17.4&&t<22.5?[kx,30+ky,kz]:work?lp[0]:null,ln:g*.12+(work?.1:0)});if(work&&!st){e.glow(lp[0],1.3,[.3,.65,1,.8*ins]);bar(r.hands[1],mad(lp[0],face,.3),.1,ST)}if(ca>.05){const s0=PA.A1.pose(Math.max(t-(done?0:0),0));const cw=done?1-ins:1;const pos=done?[K(mm,[[0,-28],[2.6,-36],[7.6,-36],[11.2,-12.4],[17,-12.4],[19.6,-28]]),0,12.6]:[-190+162*ca,0,12.6];cart(pos,[1,0,0])}}
 {const g=win(t,7.8,9.5),g2=win(t,20.1,22.5),lc=win(t,24.4,28.2,.3),q=PA.A2.pose(t).p,px=q[0],mm=done?m%23:0,ins=done?win(mm,1,6.2,.6)+win(mm,19,22.4,.6):win(t,END,99),ov=done?win(mm,10.4,14.2,.6):0;let h=[[px+1.6,9.1+ry*.2,.5],[px-1.6,9.1+ry*.2,.5]],w=g;if(g2>.01){h=[[Math.max(17,px-3),7.6,Math.max(kz-4,8)],[Math.max(17,px-3),6.4,Math.max(kz-10,8)]];w=g2}else if(lc>.01){h=[[px-3,4.4,11],[px-3,4.4,12]];w=lc}else if(ins>.01){h=[[px+1,3.2,6.6],[px-.6,2.6+sin(t*5)*.25,6.6]];w=ins}
  tech(2,'A',PA.A2,t,{awake,h,w,cr:ins*1.6,look:g>.1||(t>9&&t<17)?[px*.4,80,0]:t>17.4&&t<22.5?[kx,30+ky,kz]:ov>.1?[8,-24,20]:ins>.1?[px,1,3]:null,ln:g*.12+ov*.35+ins*.2});if(ins>.05||t>29.5)abox([37.4,.9,8.6],1.3,.9*ss(29,30,t),.8,BL)}
 const wm=(k,t)=>{if(!done)return[0,0];const p=11+k*4,q=(m+k*5)%p;return[win(q,3,4.3,.08),t-(q-3)]};
 for(const[i,s,path,gy2,gx2]of[[3,-1,PA.W1,gl,glx],[4,1,PA.W2,gr,grx]]){const ride=t<21.1,q=path.pose(t),y=ride?gy2:0,[mw,mt]=wm(i-3,t),end=ss(31.2,32.2,t);let sp=[s*26,wp,.15],aw=win(t,14.9,17.45,.35),a=wa,big=1;if(t>28){sp=i===3?[-45.4,2.6+.7*sin(m*.21),.1]:[45.8,2.7+.6*sin(m*.17),.1];aw=end;a=mw;big=.5}
  const n=face,h=add(mad(sp,n,2.0),[n[2]?(t<20?-.9:s*.9):0,.75,n[2]?0:.9]);const r=tech(i,'W',path,t,{awake,y,ride:ride,h:[mad(h,n,.7),h],w:[aw*.8,aw],look:aw>.1?sp:t<14&&t>3?[s*30,70,0]:null,cr:t>28?end*1.5:0,ln:aw*.18});
  if(aw>.5&&!st){const f=torch(r.hands[1],sp,n,a,t+i*3.3,big);if(f){if(t<18)S.gl[i===3?1:2]=f*.62;L.push([mad(sp,n,1.8),f*(big<1?1.3:5.2),[.58,.78,1]])}}else if(aw>.05)torch(r.hands[1],sp,n,0,t,1);
  if(!st){if(t>15&&t<18.5)sparks(t,15.15+i*.013,17.3,118,b=>[s*26,torchY(b),.3],face,.88,0);if(t>15&&t<20){smoke(t,15.2+i*.07,17.3,6.5,b=>[s*26,torchY(b),.3],face,.30,1)}if(done&&(mw>0||mt>0)){sparks(t,mt,mt+1.3,34,()=>sp,n,.62,0,.13);smoke(t,mt+.2,mt+1.3,3,()=>sp,n,.15,.55)}}}
 if(t>15.1&&t<20)for(const s of[-1,1]){const k=1-ss(17.3,20,t),y=torchY(t);for(let i=0;i<9;i++){const y0=y+1.1+i*3.1,y1=Math.min(100,y0+3.1);if(y0>=100)break;const c=k*Math.exp(-i*.42);e.streak([s*26,y0,.3],[s*26,y1,.3],.95,[1,.42,.08],.42*c);e.streak([s*26,y0,.3],[s*26,y1,.3],.34,[1,.45+.4*c,.10+.5*c*c],Math.min(1,1.3*c))}}
 {const w1=win(t,11,14.2),w2=win(t,25,26.9),we=ss(31.6,END,t),y=t<29.7?0:gl,sp=t<20?[-42+1.6*sin(WC*2.1),7.2+1.3*cos(WC*2.7),0]:t<29?[-7.5+1.6*sin(WC*2.1),7.2+1.3*cos(WC*2.7),0]:[-37.2+2.2*sin(t*1.25),y+7.0+1.5*cos(t*1.7),0],w=Math.max(w1,w2,we),r=tech(5,'P',PA.P1,t,{awake,y,ride:t>29.75,h:[null,mad(sp,face,1.3)],w:[0,w],look:w>.2?sp:null,ln:w*.12});if(w>.6)polish(r.hands[1],sp,face,t,w)}
 {const w1=win(t,11.7,14.2),w2=win(t,25.3,27.1),we=ss(END-.2,END+.6,t),y=t<30.7?0:lh,sd=t>29,n=sd?[1,0,0]:face,sp=t<20?[42+1.6*sin(WC*2.3),7.2+1.3*cos(WC*2.6),0]:t<29?[7.5+1.6*sin(WC*2.3),7.2+1.3*cos(WC*2.6),0]:[50,y+6.9+1.5*cos(t*1.6),-11+2*sin(t*1.2)],w=Math.max(w1,w2,we),r=tech(6,'P',PA.P2,t,{awake,y:t>30.7?y:0,ride:t>END,h:[null,mad(sp,n,1.3)],w:[0,w],look:w>.2?sp:null,ln:w*.12});if(w>.6)polish(r.hands[1],sp,n,t,w)}
 {const y=t<23.6?0:t<28.7?gr:K(t,[[28.7,100]]),r=quad(PA.S1,t,{awake,y}),mm=done?m%20:0,a=st?0:win(t,1.2,4.6)*.8+win(t,5,9)*.7+(done?.6*(win(mm,3.4,6.6)+win(mm,12.4,16.6)):0),d=t<5?mad(r.h,r.f,6):null;if(a>.02){const s=[r.f[2],0,-r.f[0]];if(t<4.7||done){const c=mad(r.h,r.f,3.2+1.4*sin(t*2));c[1]=y+.08;scan(r.h,mad(c,s,-3.2),mad(c,s,3.2),a,t)}else{const yy=3+18*(.5+.5*sin(t*1.5)),x=t<7.6?-38+0:38;scan(r.h,[-13,yy*.5,-6],[13,yy*.5,-6],a*.5,t)}}}
 {const p=done?K(m%32,drL):K(t,dr),bobp=add(p,t>1.8?[0,sin(WC*2.2)*.5,0]:[0,0,0]),vx=((done?K((m+.2)%32,drL):K(t+.2,dr))[0]-p[0])*.05,on=t<1.2?awake*.4:1,wrd=(t>27.5&&t<30)||(done&&m%32>11&&m%32<19),f=norm([p[0]>55&&!wrd?-1:-.12,-.05,-1]);drone(bobp,norm([f[0],0,f[2]]),t,on,cl(vx,-.3,.3));
  if(!st){let a=0,l=null;const u=(c,w,y,z)=>[[c-w,y,z],[c+w,y,z]];if(t>7.7&&t<9){a=win(t,7.9,8.8,.2);l=u(-38,12,96-90*ss(7.8,9,t),.1)}else if(t>9.4&&t<10.9){a=win(t,9.7,10.6,.2);l=u(38,12,96-90*ss(9.6,10.9,t),.1)}else if(t>22.2&&t<23.8){a=win(t,22.5,23.5,.2);l=u(0,17,2+46*ss(22.4,23.8,t),.1)}else if(t>28.2&&t<30){a=win(t,28.5,29.7,.25);const x=-60+121*ss(28.3,30,t);l=[[x,-12,17.2],[x,-39,17.2]]}
   else if(done){const q=m%32;if(q<9){a=.75*win(q,1,8,.8);l=u(0,17,24+18*cos(q*1.1),.1)}else if(q>12&&q<18.6){a=.7*win(q,12.8,17.6,.6);const x=-56+112*ss(12.6,18.2,q);l=[[x,-12,17.2],[x,-39,17.2]]}else if(q>23.5&&q<28.5){a=.6*win(q,24.4,27.6,.6);l=u(38,12,60+26*sin(q*1.2),.1)}}
   if(l&&a>.02)scan(add(bobp,[0,-.7,-1]),l[0],l[1],a,t)}}
 /* --- keystone activation, finishing sheen, breathing --- */
 blueOn=ss(22.75,23.6,t);S.gl[0]=st&&done?0:1.5*win(t,23.35,23.55,.5)*(1-ss(23.6,25,t)*.5)+(done?.10*(.5-.5*cos(m*.55)):0);if(t>22.7&&t<23.9){const y=K(t,[[22.75,0],[23.6,50]]),a=win(t,22.85,23.5,.2);e.line([-17,y,.4],[17,y,.4],.5,[.4*a,.7*a,1*a,1]);e.glow([0,y,1],22,[.05,.16,.55,.6*a])}
 S.sw=[K(t,[[30,500],[31.9,2900]]),.42*win(t,30.2,31.6,.3)];if(done&&!st){const q=m%17;S.sw=[500+2500*ss(9,12.5,q),.16*win(q,9.4,12,.5)]}
 /* --- point lights that reach the robots --- */
 L.push([[0,26,7],1.3*blueOn*(1+S.gl[0]),[.08,.25,1]]);if(lampK>.02)L.push([[-70,90,-30],1.5*lampK,[.7,.85,1]]);const P=new Float32Array(16),C=new Float32Array(12);L.slice(0,4).forEach((l,i)=>{P.set([...l[0],l[1]],i*4);C.set(l[2],i*3)});S.L={p:P,c:C};S.view=o.view;return S}};
})();
