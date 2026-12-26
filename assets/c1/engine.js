/* MFREX C1 Keystone: WebGL2 engine. No library.
   The monument is never redrawn: every frame shows path-traced plates made with the Draft 01 camera, light and C1 vectors.
   Modules move as real 3D meshes that carry their own path-traced surface (home-position projection). Robots and machines are live 3D. */
(function(){'use strict';
const D2=Math.PI/180,az=24*D2,el=5.8*D2,R=1100,TG=[-1,29.5,-6],HF=Math.tan(9.9*D2/2);
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],mad:(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
const EY=V.add(TG,V.mul([Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)],R)),fw=V.norm(V.sub(TG,EY)),rt=V.norm(V.cross(fw,[0,1,0])),up=V.cross(rt,fw);
const project=p=>{const q=V.sub(p,EY),d=V.dot(q,fw);return[(V.dot(q,rt)/d/(HF*1.6)+1)*1440,(1-V.dot(q,up)/d/HF)*900]};
const f3=a=>`vec3(${a.map(v=>v.toFixed(6)).join(',')})`;
const PROJ=`uniform vec4 uV;uniform vec2 uS;
vec4 pr(vec3 p){vec3 q=p-${f3(EY)};float d=dot(q,${f3(fw)});float X=(dot(q,${f3(rt)})/${(HF*1.6).toFixed(8)}+d)*1440.,Y=(d-dot(q,${f3(up)})/${HF.toFixed(8)})*900.;
return vec4((X-uV.x*d)*2.*uV.z/uS.x,-(Y-uV.y*d)*2.*uV.z/uS.y,3.0*d-3400.,d);}
vec2 home(vec3 p){vec3 q=p-${f3(EY)};float d=dot(q,${f3(fw)});return vec2((dot(q,${f3(rt)})/d/${(HF*1.6).toFixed(8)}+1.)*1440.,(1.-dot(q,${f3(up)})/d/${HF.toFixed(8)})*900.);}`;
const SRGB=`vec3 toL(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}vec3 toS(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float vig(vec2 f,vec2 s){vec2 u=f/s;float r=pow((u.x-.5)/.62,2.)+pow((.52-u.y)/.66,2.);return 1.-.2*pow(clamp(r,0.,1.6),1.5);}`;
const H='#version 300 es\nprecision highp float;precision highp int;\n';
const SH={
plate:[H+'void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,1.,1.);}',
H+SRGB+`uniform sampler2D tW,tA,tB,tF,tG,tL,tR;uniform vec4 uV;uniform vec2 uS;uniform vec4 uMix;/*f, revealY, revealSoft, mode*/uniform float uAll;uniform float uLt[5];uniform float uBx[4];uniform vec4 uGl;/*G,WL,WR,time*/uniform vec4 uEx;/*exposure,x,y,radius*/uniform vec2 uSw;uniform float uRis,uWy;out vec4 o;
float ed(vec2 u,vec2 a){vec2 d=min(u,1.-u)*a;return smoothstep(0.,46.,min(d.x,d.y));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=uV.xy+vec2(gl_FragCoord.x-uS.x*.5,uS.y*.5-gl_FragCoord.y)/uV.z;
vec3 c=texture(tW,(p+vec2(720.,450.))/vec2(4320.,2700.)).rgb;vec2 q=p-vec2(760.,190.),u=q/vec2(1360.,1110.),v=q/vec2(1360.,1430.);float m=ed(clamp(u,0.,1.),vec2(1360.,1110.));
float f=uMix.x;if(uMix.w>.5)f=smoothstep(uMix.y+uMix.z,uMix.y-uMix.z,p.y*(uMix.w>1.5?-1.:1.));
if(m>0.){vec3 a=mix(c,texture(tA,u).rgb,m),b=mix(c,texture(tB,u).rgb,m);c=mix(a,b,f);}
float mf=ed(clamp(v,0.,1.),vec2(1360.,1430.));if(mf>0.){float k=uLt[4];for(int i=0;i<4;i++){if(p.x<uBx[i]+(p.y-1400.)*.0){k=uLt[i];break;}}
 k*=smoothstep(1262.,1292.,p.y+(p.x-1440.)*-.058);k=max(k,uAll);c=mix(c,texture(tF,v).rgb,mf*k);}
vec3 l=toL(c);float r=length((p-uEx.yz)*vec2(1.,1.25))/uEx.w;l*=mix(uEx.x,1.,smoothstep(1.,.35,r)*step(.001,uEx.w-1.));
if(mf>0.){vec3 g=texture(tG,v).rgb;g*=g;vec2 w=v-vec2(0.,uWy/1430.);vec3 a=texture(tL,w).rgb,b=texture(tR,w).rgb;float su=smoothstep(.02,.12,dot(l,vec3(.3,.5,.2)));a*=a*su;b*=b*su;vec3 add=g*uGl.x*1.6+a*uGl.y*vec3(.72,.86,1.)+b*uGl.z*vec3(.72,.86,1.);add*=mf;l+=add*(1.-min(l,.96));}
float sw=exp(-pow((p.x+p.y*.45-uSw.x)/70.,2.))*uSw.y;l*=1.+sw*smoothstep(.05,.22,dot(l,vec3(.3,.5,.2)));
l*=1.+uRis*smoothstep(1240.,1300.,p.y)*smoothstep(1750.,1500.,p.y);
l*=vig(gl_FragCoord.xy,uS);o=vec4(toS(l)+(h(gl_FragCoord.xy+fract(uGl.w)*61.)-.5)*.010,1.);}`],
mod:[H+PROJ+'layout(location=0)in vec3 a;uniform mat4 uM;out vec2 u;void main(){u=home(a);gl_Position=pr((uM*vec4(a,1.)).xyz);}',
H+SRGB+`uniform sampler2D t;uniform vec4 uT;uniform vec4 uC;uniform vec2 uS2;in vec2 u;out vec4 o;void main(){if(uT.x<0.){o=uC;return;}vec3 c=toL(texture(t,(u-vec2(760.,190.))/vec2(1360.,uT.x)).rgb);c=c*uC.rgb;o=vec4(toS(c*vig(gl_FragCoord.xy,uS2)),uC.a);}`],
bot:[H+PROJ+`layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec4 m0;layout(location=3)in vec4 m1;layout(location=4)in vec4 m2;layout(location=5)in vec4 c;layout(location=6)in vec2 k;uniform vec4 uF[3];out vec3 P,N;out vec4 C;out vec2 K;
void main(){P=vec3(dot(m0,vec4(a,1.)),dot(m1,vec4(a,1.)),dot(m2,vec4(a,1.)));vec3 X=vec3(m0.x,m1.x,m2.x),Y=vec3(m0.y,m1.y,m2.y),Z=vec3(m0.z,m1.z,m2.z);N=X*(n.x/max(dot(X,X),1e-9))+Y*(n.y/max(dot(Y,Y),1e-9))+Z*(n.z/max(dot(Z,Z),1e-9));C=c;K=k;
vec4 w=vec4(P,1.);gl_Position=pr(vec3(dot(uF[0],w),dot(uF[1],w),dot(uF[2],w)));}`,
H+SRGB+`in vec3 P,N;in vec4 C;in vec2 K;uniform int uMode;uniform vec4 uL[4];uniform vec3 uLc[4];uniform float uE;uniform vec2 uS2;out vec4 o;
float lb(vec3 r,vec3 d,float w,float ro){float s=w+ro*.55;float c=1.-dot(r,d);return exp(-c/(s*s*.5))*(w*w+.02)/(s*s*.6+.02);}
void main(){if(uMode==1){float a=.46*exp(-P.y/15.);o=vec4(.002,.004,.012,a);return;}if(uMode==2){if(P.z<.05)discard;o=vec4(.004,.006,.014,.42*exp(-P.z/9.));return;}
vec3 n=normalize(N),v=normalize(${f3(EY)}-P);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float ro=K.x,me=K.y;vec3 b=C.rgb;
/* R05 wire rope: K.x=2 marks a rope, K.y is its travel. Six strands laid in a helix; the lay fades out before it can shimmer at small sizes */
if(ro>1.5){float ph=(P.y-K.y)*.665*6.28318+atan(n.z,n.x)*2.,st=.5+.5*cos(ph),vis=1.-smoothstep(.9,2.6,fwidth((P.y-K.y)*4.18));float gr=mix(.62,st,vis);b*=mix(.42,1.28,gr);n=normalize(n+vec3(0.,sin(ph)*.45*vis,0.));ro=.34;me=.9;}vec3 f0=mix(vec3(.04),b,me),df=b*(1.-me*.86);
const vec3 k1=vec3(-.497,.225,.838),k2=vec3(-.12,.99,.07),k3=vec3(.52,.05,-.85),k4=vec3(-.985,.08,-.16);
vec3 e=vec3(1.,.985,.965)*(3.*lb(r,k1,.34,ro)+2.6*lb(r,k2,.5,ro))+vec3(.62,.8,1.)*(5.*lb(r,k3,.22,ro)+2.8*lb(r,k4,.22,ro))+vec3(.030,.055,.12)*(1.1+.6*r.y);
vec3 d=vec3(1.,.985,.965)*(1.15*max(dot(n,k1)*.8+.2,0.)+.95*max(dot(n,k2)*.75+.25,0.))+vec3(.6,.8,1.)*(.8*max(dot(n,k3),0.)+.4*max(dot(n,k4),0.))+vec3(.05,.08,.16);
float fr=pow(1.-max(dot(n,v),0.),5.);vec3 c=(d*df*.62+e*(f0+(1.-f0)*fr*(1.-ro)*.6))*uE;
for(int i=0;i<4;i++){vec3 q=uL[i].xyz-P;float z=dot(q,q);vec3 l=q/sqrt(z);float at=uL[i].w/(1.+z*.012);vec3 hh=normalize(l+v);c+=uLc[i]*at*(df*max(dot(n,l),0.)+f0*pow(max(dot(n,hh),0.),mix(80.,10.,ro))*1.6);}
c+=b*C.a;c=c/(1.+max(max(c.r,c.g),c.b)*.32);float a=1.;if(uMode==3){a=.30*exp(-P.y/13.);}o=vec4(toS(c*vig(gl_FragCoord.xy,uS2)),a);}`],
holo:[H+PROJ+'layout(location=0)in vec3 a;out vec3 P;void main(){P=a;gl_Position=pr(a);gl_Position.z+=.0006*gl_Position.w;}',
H+`in vec3 P;uniform vec4 uH;/*alpha,reveal y,scan y,time*/uniform vec2 uY;out vec4 o;void main(){if(P.y>uH.y)discard;vec3 n=normalize(cross(dFdx(P),dFdy(P))),v=normalize(${f3(EY)}-P);float f=1.-abs(dot(n,v));
float ln=.5+.5*sin(P.y*7.5-uH.w*2.2);ln=mix(1.,ln*ln,.42);float sc=exp(-pow((P.y-uH.z)/2.6,2.)),tr=smoothstep(26.,0.,uH.z-P.y)*step(P.y,uH.z);float ft=exp(-(uH.y-P.y)*.45)*uY.x;
vec2 g=abs(fract(vec2(P.x+P.z*.0,P.y)/10.+.5)-.5)*10.;float gd=exp(-min(g.x,g.y)*min(g.x,g.y)*42.)*step(.8,abs(n.z));float base=mix(.55,1.,smoothstep(uY.y+60.,uY.y,P.y));
float k=(.070+.22*f*f)*ln*base+.040*gd+.20*sc+.05*tr+.55*ft;o=vec4(vec3(.09,.30,1.)*k*uH.x+vec3(.25,.35,.4)*(sc*.16+ft*.3)*uH.x,0.);}`],
edge:[H+PROJ+`layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec2 k;uniform float uW;out vec3 P;out float S;void main(){vec4 p=pr(a),q=pr(b);vec2 d=normalize((q.xy/q.w-p.xy/p.w)*uS+vec2(1e-6,0.));vec4 c=k.x<.5?p:q;P=k.x<.5?a:b;S=k.y;c.xy+=vec2(-d.y,d.x)*k.y*uW*2./uS*c.w;c.z+=.0004*c.w;gl_Position=c;}`,
H+`in vec3 P;in float S;uniform vec4 uH;uniform float uG;out vec4 o;void main(){if(P.y>uH.y)discard;float e=1.-abs(S);e=uG>.5?e*e*.16:smoothstep(0.,.7,e)*.62;float sc=exp(-pow((P.y-uH.z)/3.4,2.));o=vec4(mix(vec3(.16,.45,1.),vec3(.62,.86,1.),sc*.8)*e*(1.+1.5*sc)*uH.x,0.);}`],
add:[H+PROJ+'layout(location=0)in vec3 a;layout(location=1)in vec4 c;layout(location=2)in vec2 u;out vec4 C;out vec2 U;void main(){C=c;U=u;gl_Position=pr(a);}',
H+`in vec4 C;in vec2 U;out vec4 o;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){if(C.a<-3.){float k=smoothstep(0.,.75,1.-abs(U.y))*min(1.,-C.a-4.);o=vec4(C.rgb*k,k*.92);return;}if(C.a>2.&&C.a<3.){float k=exp(-3.4*dot(U,U))-.034;k=max(k,0.)*(C.a-2.);o=vec4(C.rgb*k,k);return;}if(C.a>3.){float sd=floor(C.a),al=fract(C.a);float d=dot(U,U);float n=ns(U*2.3+sd*3.1)*.6+ns(U*5.1-sd)*.4;float k=smoothstep(1.,.05,d+ (n-.5)*.9)*al;o=vec4(C.rgb*k,k);return;}float k=C.a<0.?1.-abs(U.y):exp(-3.2*dot(U,U))-.04;o=vec4(C.rgb*max(k,0.)*abs(C.a),0.);}`]};
/* ---- geometry ---- */
function boxGeo(b){const P=[],N=[],q=(a,b,c,d)=>{const n=V.norm(V.cross(V.sub(b,a),V.sub(c,a)));for(const p of[a,b,c,a,c,d]){P.push(...p);N.push(...n)}},s=1-b,A=[[0,1,2],[1,2,0],[2,0,1]];
 const pt=(ax,i,j,k,vi,vj,vk)=>{const p=[0,0,0];p[i]=vi;p[j]=vj;p[k]=vk;return p};
 for(const[i,j,k]of A)for(const g of[1,-1]){const a=pt(0,i,j,k,g,-s,-s),c1=pt(0,i,j,k,g,s,-s),c2=pt(0,i,j,k,g,s,s),c3=pt(0,i,j,k,g,-s,s);g>0?q(a,c1,c2,c3):q(a,c3,c2,c1);
  if(b)for(const h of[1,-1]){const e1=pt(0,i,j,k,g,h*s,-s),e2=pt(0,i,j,k,g*s,h,-s),e3=pt(0,i,j,k,g*s,h,s),e4=pt(0,i,j,k,g,h*s,s);g*h>0?q(e1,e2,e3,e4):q(e1,e4,e3,e2)}}
 if(b)for(const x of[1,-1])for(const y of[1,-1])for(const z of[1,-1]){const a=[x,y*s,z*s],c=[x*s,y,z*s],d=[x*s,y*s,z],t=x*y*z>0?[a,c,d]:[a,d,c],n=V.norm([x,y,z]);for(const p of t){P.push(...p);N.push(...n)}}
 return[P,N]}
function cylGeo(n){const P=[],N=[],c=[...Array(n+1)].map((_,i)=>[Math.cos(i/n*2*Math.PI),Math.sin(i/n*2*Math.PI)]);for(let i=0;i<n;i++){const[a,b]=c[i],[d,e]=c[i+1];P.push(a,-1,b,a,1,b,d,1,e,a,-1,b,d,1,e,d,-1,e);N.push(a,0,b,a,0,b,d,0,e,a,0,b,d,0,e,d,0,e);for(const s of[1,-1]){P.push(0,s,0,a,s,b,d,s,e);for(let k=0;k<3;k++)N.push(0,s,0)}}return[P,N]}
function sphGeo(n,m){const P=[],p=(i,j)=>{const a=i/n*2*Math.PI,b=j/m*Math.PI;return[Math.cos(a)*Math.sin(b),Math.cos(b),Math.sin(a)*Math.sin(b)]};for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);P.push(...a,...b,...c,...a,...c,...d)}return[P,P.slice()]}

class Engine{
 constructor(cv){const gl=this.gl=cv.getContext('webgl2',{antialias:true,stencil:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL2');this.cv=cv;this.tex={};
  this.P={};for(const k in SH){const p=gl.createProgram();SH[k].forEach((s,i)=>{const o=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(k+': '+gl.getShaderInfoLog(o))});gl.linkProgram(p);const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}this.P[k]={p,u}}
  this.empty=gl.createVertexArray();
  this.shapes=[boxGeo(.27),cylGeo(14),sphGeo(12,8),boxGeo(0)].map(([p,n])=>{const v=gl.createVertexArray();gl.bindVertexArray(v);for(const[l,d]of[[0,p],[1,n]]){gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0)}
   const ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,1400*72,gl.DYNAMIC_DRAW);[[2,4,0],[3,4,16],[4,4,32],[5,4,48],[6,2,64]].forEach(([l,s,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,72,o);gl.vertexAttribDivisor(l,1)});return{v,ib,n:p.length/3,d:new Float32Array(1400*18),c:0}});
  this.av=gl.createVertexArray();gl.bindVertexArray(this.av);this.ab=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.ab);this.ad=new Float32Array(9*6*1600);gl.bufferData(gl.ARRAY_BUFFER,this.ad.byteLength,gl.DYNAMIC_DRAW);[[0,3,0],[1,4,12],[2,2,28]].forEach(([l,s,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,36,o)});this.an=0;
  this.mods={};for(const k in C1_PROXY){const[f,n,b]=C1_PROXY[k],s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);this.mods[k]=this.mesh(Float32Array.from(new Int16Array(u.buffer),v=>v/100),f)}
  this.edges={};for(const k in C1_EDGES){const L=C1_EDGES[k],d=[];for(let i=0;i<L.length;i+=6){const a=L.slice(i,i+3),b=L.slice(i+3,i+6);for(const[e,s]of[[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]])d.push(...a,...b,e,s)}
   const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,2,24]].forEach(([l,s,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,32,o)});this.edges[k]={v,n:d.length/8}}
  const X=900;this.top=this.mesh(new Float32Array([-X,0,17,X,0,17,X,0,-520,-X,0,17,X,0,-520,-X,0,-520]),2);this.ris=this.mesh(new Float32Array([-X,0,17,-X,-400,17,X,-400,17,-X,0,17,X,-400,17,X,0,17]),2);
  this.BX=[-32.4,-11.3,12.7,34.5].map(x=>project([x,-25,17])[0]);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)}
 mesh(d,f){const gl=this.gl,v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);return{v,f:f*3,n:d.length/3}}
 async load(src,small){const gl=this.gl;await Promise.all(Object.keys(src).map(async k=>{const im=new Image();im.src=src[k];await im.decode();let s=im;const mx=gl.getParameter(gl.MAX_TEXTURE_SIZE),q=Math.min(small?.62:1,mx/im.width);if(q<1){s=document.createElement('canvas');s.width=Math.round(im.width*q);s.height=Math.round(im.height*q);s.getContext('2d').drawImage(im,0,0,s.width,s.height)}
   const t=this.tex[k]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,s);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE)}))}
 begin(){for(const s of this.shapes)s.c=0;this.an=0}
 inst(k,c,X,Y,Z,m){const s=this.shapes[k];if(s.c>=1400)return;const d=s.d,o=s.c++*18;for(let i=0;i<3;i++){d[o+i*4]=X[i];d[o+i*4+1]=Y[i];d[o+i*4+2]=Z[i];d[o+i*4+3]=c[i]}for(let i=0;i<6;i++)d[o+12+i]=m[i]}
 quad(a,b,c,d,col,hard){if(this.an>=1600)return;let o=this.an++*54;const A=this.ad,al=hard?-col[3]:col[3];for(const[p,u,v]of[[a,-1,-1],[b,1,-1],[c,1,1],[a,-1,-1],[c,1,1],[d,-1,1]]){A[o]=p[0];A[o+1]=p[1];A[o+2]=p[2];A[o+3]=col[0];A[o+4]=col[1];A[o+5]=col[2];A[o+6]=al;A[o+7]=hard?0:u;A[o+8]=v;o+=9}}
 glow(p,r,col){const x=V.mul(rt,r),y=V.mul(up,r);this.quad(V.sub(V.sub(p,x),y),V.sub(V.add(p,x),y),V.add(V.add(p,x),y),V.add(V.sub(p,x),y),col)}
 tint(p,r,col,al){if(al<.006)return;const x=V.mul(rt,r),y=V.mul(up,r);this.quad(V.sub(V.sub(p,x),y),V.sub(V.add(p,x),y),V.add(V.add(p,x),y),V.add(V.sub(p,x),y),[...col,2+Math.min(.99,Math.max(.001,al))])}
 streak(a,b,w,col,al){const s=V.mul(V.norm(V.cross(V.sub(b,a),fw)),w);this.quad(V.sub(a,s),V.sub(b,s),V.add(b,s),V.add(a,s),[...col,4+al],true)}
 puff(p,r,col,al,seed){if(al<.006)return;const x=V.mul(rt,r),y=V.mul(up,r);this.quad(V.sub(V.sub(p,x),y),V.sub(V.add(p,x),y),V.add(V.add(p,x),y),V.add(V.sub(p,x),y),[...col,4+(seed%40)+Math.min(.95,al)])}
 line(a,b,w,col){const s=V.mul(V.norm(V.cross(V.sub(b,a),fw)),w);this.quad(V.sub(a,s),V.sub(b,s),V.add(b,s),V.add(a,s),col,true)}
 use(k){const gl=this.gl,q=this.P[k];gl.useProgram(q.p);if(q.u.uV)gl.uniform4f(q.u.uV,this.vw[0],this.vw[1],this.vw[2],0);if(q.u.uS)gl.uniform2f(q.u.uS,this.cv.width,this.cv.height);if(q.u.uS2)gl.uniform2f(q.u.uS2,this.cv.width,this.cv.height);return q.u}
 bind(u,i,t){const gl=this.gl;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,i)}
 bots(mode,F,ex,L){const gl=this.gl,u=this.use('bot');gl.uniform1i(u.uMode,mode);gl.uniform4fv(u.uF,F);gl.uniform1f(u.uE,ex);gl.uniform4fv(u.uL,L.p);gl.uniform3fv(u.uLc,L.c);for(const s of this.shapes)if(s.c){gl.bindVertexArray(s.v);gl.drawArraysInstanced(gl.TRIANGLES,0,s.n,s.c)}}
 render(S){const gl=this.gl,T=this.tex;this.vw=S.view;gl.viewport(0,0,this.cv.width,this.cv.height);gl.colorMask(true,true,true,true);gl.depthMask(true);gl.stencilMask(255);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);
  let u=this.use('plate');gl.disable(gl.DEPTH_TEST);[['tW','W0'],['tA',S.A],['tB',S.B],['tF','S7'],['tG','G'],['tL','WL'],['tR','WR']].forEach((t,i)=>this.bind(u[t[0]],i,T[t[1]]));
  gl.uniform4fv(u.uMix,S.mix);gl.uniform1f(u.uAll,S.all);gl.uniform1fv(u.uLt,S.lt);gl.uniform1fv(u.uBx,this.BX);gl.uniform4fv(u.uGl,S.gl);gl.uniform4fv(u.uEx,S.ex);gl.uniform2fv(u.uSw,S.sw);gl.uniform1f(u.uRis,S.ris||0);gl.uniform1f(u.uWy,S.wy||0);gl.bindVertexArray(this.empty);gl.drawArrays(gl.TRIANGLES,0,3);
  /* depth + stencil of what the plate already shows */
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.STENCIL_TEST);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);gl.colorMask(false,false,false,false);u=this.use('mod');const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];gl.uniformMatrix4fv(u.uM,false,I);gl.uniform4f(u.uT,-1,0,0,0);
  const dr=(m,s,e)=>{gl.bindVertexArray(m.v);gl.drawArrays(gl.TRIANGLES,s,e)};gl.stencilFunc(gl.ALWAYS,1,255);dr(this.top,0,6);gl.stencilFunc(gl.ALWAYS,4,255);dr(this.ris,0,6);
  for(const k of S.locked){const m=this.mods[k];gl.stencilFunc(gl.ALWAYS,3,255);dr(m,m.f,m.n-m.f);gl.stencilFunc(gl.ALWAYS,2,255);dr(m,0,m.f)}
  gl.colorMask(true,true,true,true);
  for(const s of this.shapes)if(s.c){gl.bindBuffer(gl.ARRAY_BUFFER,s.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,s.d,0,s.c*18)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INVERT);
  if(S.fx){gl.disable(gl.DEPTH_TEST);gl.stencilMask(16);gl.stencilFunc(gl.EQUAL,1,0x17);this.bots(3,[1,0,0,0,0,-1,0,0,0,0,1,0],S.be,S.L);gl.enable(gl.DEPTH_TEST)}
  gl.stencilMask(32);gl.stencilFunc(gl.EQUAL,1,0x27);this.bots(1,[1,.3,0,0,0,0,0,.05,0,-.5,1,0],1,S.L);
  gl.stencilFunc(gl.EQUAL,2,0x27);this.bots(2,[1,0,.45,0,0,1,-.5,0,0,0,0,.08],1,S.L);gl.stencilMask(255);
  /* moving modules */
  gl.disable(gl.STENCIL_TEST);gl.depthMask(true);u=this.use('mod');
  for(const m of S.moving){const g=this.mods[m.k];gl.uniformMatrix4fv(u.uM,false,m.M);this.bind(u.t,0,T[m.t]);gl.uniform4f(u.uT,m.t==='S7'?1430:1110,0,0,0);gl.uniform4f(u.uC,m.e,m.e,m.e,m.a);dr(g,0,g.n)}
  gl.disable(gl.BLEND);
  /* volumetric blueprint: real module meshes, translucent, hidden wherever physical metal is in front of them */
  const HL=S.holo.filter(h=>h.a>.004);if(HL.length){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);let q=this.use('holo');for(const h of HL){const g=this.mods[h.k];gl.uniform4f(q.uH,h.a,h.y,h.s,S.gl[3]);gl.uniform2f(q.uY,h.f,h.b);dr(g,0,g.n)}
   q=this.use('edge');gl.enable(gl.STENCIL_TEST);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);gl.stencilFunc(gl.EQUAL,0,2);const px=this.vw[2];for(const[w,g]of[[Math.max(1.1,2.3*px),0],[Math.max(4,13*px),1]]){gl.uniform1f(q.uW,w);gl.uniform1f(q.uG,g);for(const h of HL){const e=this.edges[h.k];gl.uniform4f(q.uH,h.a,h.y,h.s,0);gl.bindVertexArray(e.v);gl.drawArrays(gl.TRIANGLES,0,e.n)}}gl.disable(gl.STENCIL_TEST);gl.depthMask(true);gl.disable(gl.BLEND)}
  this.bots(0,[1,0,0,0,0,1,0,0,0,0,1,0],S.be,S.L);
  if(this.an){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);this.use('add');gl.bindVertexArray(this.av);gl.bindBuffer(gl.ARRAY_BUFFER,this.ab);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.ad,0,this.an*54);gl.drawArrays(gl.TRIANGLES,0,this.an*6);gl.depthMask(true)}
 }}
window.C1Engine=Engine;window.C1V=V;window.C1project=project;})();
