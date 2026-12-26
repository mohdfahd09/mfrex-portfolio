/* MFREX Robotic Unveiling: WebGL2 engine. No library.
   Materials, sky, skyline and tone curve are real-time ports of the AUREX Render V3 renderer (rt3.cpp). */
(function(){'use strict';
/* ------------------------------------------------------------------ maths (column-major mat4) */
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],mad:(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)};
const M={
 id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
 cols:(x,y,z,t)=>new Float32Array([x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,t[0],t[1],t[2],1]),
 T:(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]),
 S:(x,y,z)=>new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]),
 RY:a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])},
 RZ:a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])},
 mul:(...L)=>L.reduce((a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}),
 inv:m=>{const r=new Float32Array(16);for(let i=0;i<3;i++)for(let j=0;j<3;j++)r[j*4+i]=m[i*4+j];for(let i=0;i<3;i++)r[12+i]=-(r[i]*m[12]+r[4+i]*m[13]+r[8+i]*m[14]);r[15]=1;return r},  /* rigid only */
 pt:(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]],
 view:(e,f,up=[0,1,0])=>{const z=V.mul(f,-1),x=V.norm(V.cross(up,z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])},
 proj:(tx,ty,n,f,sx=0,sy=0)=>new Float32Array([1/tx,0,0,0,0,1/ty,0,0,-sx,-sy,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])};
/* ------------------------------------------------------------------ mesh builder: rounded box, cylinder, sphere, triangles */
class Mesh{constructor(){this.p=[];this.a=[];this.i=[];this.n=0}
 v(x,y,z,nx,ny,nz,t,m,k){this.p.push(x,y,z);this.a.push(nx*127,ny*127,nz*127,0,t[0]*127,t[1]*127,t[2]*127,0,m,k,0,0);return this.n++}
 box(m,c,h,r=.006,ax=[1,0,0],ay=[0,1,0]){const az=V.cross(ax,ay),A=[ax,ay,az],mn=Math.min(h[0],h[1],h[2]);r=Math.min(r,mn*.98);const t=h[0]>=h[1]&&h[0]>=h[2]?ax:h[1]>=h[2]?ay:az,id=[];
  for(let q=0;q<8;q++){const s=[q&1?1:-1,q&2?1:-1,q&4?1:-1];for(let f=0;f<3;f++){const d=[0,1,2].map(i=>s[i]*(i===f?h[i]:h[i]-r)),n=A[f];id.push(this.v(...[0,1,2].map(i=>c[i]+ax[i]*d[0]+ay[i]*d[1]+az[i]*d[2]),n[0]*s[f],n[1]*s[f],n[2]*s[f],t,m,0))}}
  const I=(q,f)=>id[q*3+f],Q=(a,b,c2,d)=>this.i.push(a,b,c2,a,c2,d);
  for(let f=0;f<3;f++){const u=1<<((f+1)%3),w=1<<((f+2)%3),z=1<<f;for(const b of[0,z])Q(I(b,f),I(b|u,f),I(b|u|w,f),I(b|w,f));if(r>0){const g=(f+1)%3;for(const b of[0,u])for(const e of[0,z])Q(I(b|e,f),I(b|e|w,f),I(b|e|w,g),I(b|e,g))}}
  if(r>0)for(let q=0;q<8;q++)this.i.push(I(q,0),I(q,1),I(q,2));return this}
 slab(m,x0,x1,y0,y1,z0,z1,r=.004){return this.box(m,[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],[Math.abs(x1-x0)/2,Math.abs(y1-y0)/2,Math.abs(z1-z0)/2],r)}
 cyl(m,a,b,r,seg){const y=V.norm(V.sub(b,a)),x=V.norm(V.cross(Math.abs(y[1])>.9?[1,0,0]:[0,1,0],y)),z=V.cross(x,y);seg=seg||(r<.004?4:r<.01?6:r<.03?9:r<.1?14:r<.25?24:48);const s0=this.n;
  for(let k=0;k<=seg;k++){const q=k/seg*2*Math.PI,c=Math.cos(q),s=Math.sin(q),n=[0,1,2].map(i=>x[i]*c+z[i]*s);for(const e of[a,b])this.v(e[0]+n[0]*r,e[1]+n[1]*r,e[2]+n[2]*r,...n,y,m,1)}
  for(let k=0;k<seg;k++){const o=s0+k*2;this.i.push(o,o+1,o+3,o,o+3,o+2)}
  if(r>.0035)for(const[e,g]of[[a,-1],[b,1]]){const o=this.n;for(let k=0;k<seg;k++){const q=k/seg*2*Math.PI,c=Math.cos(q)*r,s=Math.sin(q)*r;this.v(e[0]+x[0]*c+z[0]*s,e[1]+x[1]*c+z[1]*s,e[2]+x[2]*c+z[2]*s,y[0]*g,y[1]*g,y[2]*g,x,m,2)}for(let k=1;k<seg-1;k++)this.i.push(o,o+k,o+k+1)}return this}
 sph(m,c,r){const a=r<.012?6:16,b=r<.012?4:10,o=this.n;for(let j=0;j<=b;j++)for(let k=0;k<=a;k++){const t=j/b*Math.PI,q=k/a*2*Math.PI,n=[Math.sin(t)*Math.cos(q),Math.cos(t),Math.sin(t)*Math.sin(q)];this.v(c[0]+n[0]*r,c[1]+n[1]*r,c[2]+n[2]*r,...n,[0,1,0],m,2)}
  for(let j=0;j<b;j++)for(let k=0;k<a;k++){const q=o+j*(a+1)+k;this.i.push(q,q+1,q+a+2,q,q+a+2,q+a+1)}return this}
 quad(m,a,b,c,d){const n=V.norm(V.cross(V.sub(b,a),V.sub(c,a))),t=V.norm(V.sub(b,a)),i=[a,b,c,d].map(p=>this.v(...p,...n,t,m,2));this.i.push(i[0],i[1],i[2],i[0],i[2],i[3]);return this}
 load(d,buf){for(const r of rows(d.box,14,buf))this.box(r[0],[r[1],r[2],r[3]],[r[4],r[5],r[6]],r[7],[r[8],r[9],r[10]],[r[11],r[12],r[13]]);for(const r of rows(d.cyl,8,buf))this.cyl(r[0],[r[1],r[2],r[3]],[r[4],r[5],r[6]],r[7]);for(const r of rows(d.sph,5,buf))this.sph(r[0],[r[1],r[2],r[3]],r[4]);
  if(d.tri){const[po,no,mo,c,lo,sc]=d.tri,P=new Uint16Array(buf,po,c*9),N=new Int8Array(buf,no,c*9),W=new Uint8Array(buf,mo,c);for(let q=0;q<c;q++)for(let k=0;k<3;k++){const o=q*9+k*3;this.p.push(lo[0]+P[o]/65535*sc,lo[1]+P[o+1]/65535*sc,lo[2]+P[o+2]/65535*sc);this.a.push(N[o],N[o+1],N[o+2],0,127,0,0,0,W[q],2,0,0);this.i.push(this.n++)}}return this}}
const rows=(d,w,buf)=>{if(!d)return[];const f=new Float32Array(buf,d[0],d[1]*w),o=[];for(let i=0;i<d[1];i++)o.push(f.subarray(i*w,i*w+w));return o};
/* ------------------------------------------------------------------ shaders */
const H='#version 300 es\nprecision highp float;precision highp int;precision highp samplerCube;precision highp sampler2DShadow;\n';
const FSQ=H+'out vec2 v;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;v=p*.5+.5;gl_Position=vec4(p,1.,1.);}';
const NOISE=`float hashf(ivec3 k){uint h=uint(k.x)*374761393u+uint(k.y)*668265263u+uint(k.z)*1442695041u;h=(h^(h>>13))*1274126177u;return float((h^(h>>16))>>8)*(1./16777216.);}
float vnoise(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);ivec3 q=ivec3(i);
return mix(mix(mix(hashf(q),hashf(q+ivec3(1,0,0)),f.x),mix(hashf(q+ivec3(0,1,0)),hashf(q+ivec3(1,1,0)),f.x),f.y),mix(mix(hashf(q+ivec3(0,0,1)),hashf(q+ivec3(1,0,1)),f.x),mix(hashf(q+ivec3(0,1,1)),hashf(q+ivec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float r=0.,a=.5;for(int i=0;i<4;i++){r+=a*vnoise(p);p*=2.03;a*=.5;}return r;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const SKY=`vec3 sky(vec3 d){float h=length(d.xz)+1e-6,e=max(d.y/h,0.);vec3 c=mix(vec3(1.25,.72,.38),vec3(.80,.62,.48),smoothstep(0.,.09,e));c=mix(c,vec3(.25,.37,.54),smoothstep(.06,.24,e));c=mix(c,vec3(.07,.145,.30),smoothstep(.14,.50,e));c=mix(c,vec3(.025,.055,.14),smoothstep(.45,1.2,e));
float cl=fbm(vec3(d.x/h*5.5+3.,e*26.,d.z/h*5.5));cl=smoothstep(.50,.78,cl)*smoothstep(.02,.10,e)*(1.-smoothstep(.35,.7,e));return mix(c,vec3(.60,.55,.54)*(.95-.7*e),cl*.45);}
vec3 studio(vec3 d){vec3 c=mix(vec3(.07,.08,.10),vec3(.22,.24,.28),smoothstep(-.35,.55,d.y));float az=d.x/(abs(d.x)+d.z+1e-4),b=exp(-pow((az-.27)/.33,2.))*smoothstep(-.6,.4,d.y);c+=vec3(.88,.865,.84)*b;return c+vec3(.42,.52,.70)*exp(-pow((az+.62)/.22,2.))*smoothstep(-.4,.3,d.y);}
`;
const EXT=`uniform sampler2D uXZ,uXX;vec3 ext(vec3 d){if(d.z>0.&&d.z>-d.x)return studio(d);vec4 c=-d.z>=-d.x?textureLod(uXZ,vec2(d.x,d.y)/-d.z*.5+.5,0.):textureLod(uXX,vec2(-d.z,d.y)/-d.x*.5+.5,0.);vec3 q=c.rgb*c.rgb*1.6;return d.z>0.?mix(q,studio(d),smoothstep(0.,.35,d.z)):q;}
`;
/* surface shader, compiled as MAIN (camera), LITE (floor mirror) and PROBE (environment capture) */
const VS=H+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aT;layout(location=3)in vec4 aM;uniform mat4 uVP,uW;out vec3 vP,vO,vN,vT;flat out vec2 vM;
void main(){vec4 w=uW*vec4(aP,1.);vP=w.xyz;vO=aP;vN=mat3(uW)*aN.xyz;vT=mat3(uW)*aT.xyz;vM=aM.xy;gl_Position=uVP*w;}`;
const VD=H+'layout(location=0)in vec3 aP;uniform mat4 uVP,uW;void main(){gl_Position=uVP*(uW*vec4(aP,1.));}',FD=H+'void main(){}';
const FS=(mode,Q)=>H+`#define ${mode}\n#define NL ${mode==='MAIN'?Q.lights:mode==='LITE'?Q.lite:9}\n#define NM 64\n#define TAPS ${mode==='MAIN'?Q.taps:3}\n`+NOISE+`
in vec3 vP,vO,vN,vT;flat in vec2 vM;layout(location=0)out vec4 o;
uniform vec4 uMc[NM];uniform int uMt[NM];uniform vec3 uEye;uniform vec4 uE;/*emission, sweep, glow, seam*/uniform float uTime;
uniform vec3 uLo[9],uLu[9],uLv[9],uLe[9],uBo[3],uBu[3],uBv[3],uBe[3];uniform float uLob;
#ifndef PROBE
uniform samplerCube uProbe;
#endif
#ifdef MAIN
uniform sampler2D uAO,uRef;uniform vec2 uRes;uniform sampler2DShadow uS0,uS1;uniform mat4 uM0,uM1;uniform float uAOk;
#endif
const vec3 PC=vec3(.3,3.1,-11.5);
vec3 ie(vec3 a,vec3 b){float x=dot(a,b),y=abs(x),v=(.8543985+(.4965155+.0145206*y)*y)/(3.4175940+(4.1616724+y)*y),t=x>0.?v:.5*inversesqrt(max(1.-x*x,1e-7))-v;return cross(a,b)*t;}
float er(float x){return tanh(clamp(1.2*x,-4.,4.));}
/* rectangular area light: polygon irradiance for diffuse, soft box coverage of the reflected ray for specular */
vec2 rect(vec3 P,vec3 N,vec3 R,vec3 T,float al,float sg,vec3 O,vec3 U,vec3 W){vec3 n=normalize(cross(U,W)),q=P-O;float h=dot(q,n);if(h<=.01)return vec2(0.);
 vec3 a=normalize(-q),b=normalize(O+U-P),c=normalize(O+U+W-P),d=normalize(O+W-P),F=ie(a,b)+ie(b,c)+ie(c,d)+ie(d,a);vec3 C=O+.5*(U+W);if(dot(F,C-P)<0.)F=-F;float l=length(F),e=max(0.,(l*l+dot(F,N))/(l+1.));
 float k=-dot(R,n),s=0.;if(k>.02){float t=h/k;vec3 x=P+R*t-C;float lu=length(U),lw=length(W);vec3 u=U/lu,w=W/lw;float bs=t*(al*1.25+.012)/max(k,.25),bu=bs+t*sg*2.*abs(dot(T,u)),bw=bs+t*sg*2.*abs(dot(T,w)),xu=dot(x,u),xw=dot(x,w);
  s=.25*(er((lu*.5-xu)/bu)+er((lu*.5+xu)/bu))*(er((lw*.5-xw)/bw)+er((lw*.5+xw)/bw))*smoothstep(.02,.12,k)*smoothstep(-.05,.15,dot(N,normalize(C-P))+.3);}
 return vec2(e,s);}
vec3 boxp(vec3 P,vec3 R){if(P.z<-19.01||abs(P.x)>11.01)return R;P.x=clamp(P.x,-10.999,10.999);vec3 a=(vec3(11.,9.55,60.)-P)/R,b=(vec3(-11.,0.,-27.)-P)/R,t=max(a,b);vec3 q=P+R*min(t.x,min(t.y,t.z));return mix(q-PC,R*12.,q.x>10.9?smoothstep(-13.6,-12.4,q.z):0.);}/* Render V3 is open on the right beyond z -13 */
vec3 envs(vec3 P,vec3 R,float ro){
#ifdef PROBE
 return vec3(.10,.115,.14);
#else
 if(P.z<-19.46&&P.x>4.61&&P.y<5.6)return mix(vec3(.30,.26,.21),vec3(.85,.72,.55),smoothstep(-.5,.9,R.y))*uLob;
 return textureLod(uProbe,boxp(P,R),ro*5.).rgb;
#endif
}
#ifdef MAIN
float shd(sampler2DShadow s,mat4 m,vec3 P,vec3 N,float r){vec4 q=m*vec4(P+N*.02,1.);vec3 c=q.xyz/q.w*.5+.5;if(c.z>1.||c.x<0.||c.x>1.||c.y<0.||c.y>1.)return 1.;float v=0.,a=ign(gl_FragCoord.xy)*6.2832;for(int i=0;i<12;i++){float t=float(i)*2.39996+a,z=sqrt((float(i)+.5)/12.)*r;v+=texture(s,vec3(c.xy+vec2(cos(t),sin(t))*z,c.z-.0006));}v/=12.;vec2 e=smoothstep(vec2(.5),vec2(.42),abs(c.xy-.5));return mix(1.,v,e.x*e.y);}
#endif
void main(){
#ifdef LITE
 if(vP.y<.004||(vM.x>44.5&&vM.x<52.5))discard;/* the floor must not hide its own mirror image; lamps are left out of it, as in Render V3 */
#endif
 int mi=int(vM.x+.5),ty=uMt[mi];vec4 mc=uMc[mi];vec3 Vw=normalize(uEye-vP),N=normalize(vN);if(dot(N,Vw)<0.)N=-N;${mode==='MAIN'&&Q.saa?`
 vec3 nx=dFdx(N),ny=dFdy(N);float kv=min(.5*(dot(nx,nx)+dot(ny,ny)),.18);/* specular AA: normal variance inside the pixel */`:''}
 if(ty==3){vec3 e=mc.rgb*uE.x;if(uE.y>0.)e*=1.+uE.y*1.4*exp(-pow((fract(vO.x*.45+vO.z*.3-uTime*.22)-.5)*7.,2.));o=vec4(e+vec3(.010,.012,.016),1.);return;}
 vec3 T=normalize(vT+1e-5),al=mc.rgb,f0=vec3(.04);float ro=mc.a,sg=0.,kd=1.,k=vM.y;vec3 P=vP,Q=vO;
 float px=length(fwidth(Q));
 if(ty==1){f0=al;al=vec3(0.);}
 else if(ty==6){f0=al;al=vec3(0.);if(k<1.5){vec3 X=k<.5?cross(N,T):T;float u=k<.5?dot(Q,normalize(vec3(.31,.83,.47)))*640.:dot(Q,vec3(1.))*500.;f0*=.96+.07*mix(.5,vnoise(vec3(u,3.,7.)),smoothstep(1.4,.25,px*600.));if(dot(X,X)>.1){T=normalize(X);sg=.09;}}}
 else if(ty==9||ty==10){float fd=smoothstep(1.6,.3,px*520.),st=mix(.5,.6*vnoise(vec3(Q.x*1.6,Q.y*520.,2.))+.4*vnoise(vec3(Q.x*5.,Q.y*1300.,9.)),fd);T=abs(N.y)>.9?vec3(0.,0.,1.):vec3(0.,1.,0.);
  float lf=vnoise(vec3(Q.x*.9,Q.y*26.,4.))-.5;if(ty==9){f0=al*(.955+.09*st+.022*lf);al=vec3(0.);sg=.17;}else{f0=(al*.55+vec3(.05,.055,.06))*(.96+.08*st+.02*lf);al*=.75;sg=.12;}}
 else if(ty==7){if(k<.5){vec3 X=normalize(vT);if(abs(dot(N,X))<.5&&abs(N.y)<.6){float u=dot(Q,vec3(1.,0.,0.))*700.,fd=smoothstep(2.2,.6,px*700.);N=normalize(N+X*.5*sin(u)*fd);al*=mix(.86,.82+.18*cos(u),fd);}}}
 else if(ty==4){float v=fbm(vec3(P.x*.55,0.,P.z*.55)+vec3(fbm(P*.9),0.,fbm(P*.8+vec3(5.,0.,2.)))*2.4),vein=pow(max(0.,1.-abs(v-.47)*26.),2.);vec2 g=P.xz/1.8,j=abs(g-floor(g+.5))*1.8;float tone=.9+.2*hashf(ivec3(floor(g.x),3,floor(g.y)));al=al*(tone*(.85+.3*fbm(P*3.)))+vec3(.012,.014,.017)*vein;f0=vec3(.05,.052,.056);float w=max(px*.6,.0035);if(min(j.x,j.y)<w){float a=.0035/w;al=mix(al,vec3(.006,.006,.008),a);ro=mix(ro,.4,a);f0*=1.-.6*a;}
#ifdef MAIN
  if(!(P.z<-19.46&&P.x>4.61)){ro=.8;al*=vec3(.30,.36,.52);}/* satin-matte showroom floor, camera pass only */
#endif
 }
 else if(ty==5){float uu=abs(N.x)>.7?P.z:P.x;float v=fbm(vec3(uu*.35,P.y*1.3,P.z*.1)+vec3(fbm(vec3(uu,P.y,2.)*.6)*1.8)),vein=pow(max(0.,1.-abs(v-.5)*22.),2.);vec2 g=vec2(uu/1.6,P.y/3.2),j=abs(g-floor(g+.5))*vec2(1.6,3.2);float w=max(px*.7,.006);al=al*(.86+.28*v)+vec3(.012,.015,.020)*vein;if(min(j.x,j.y)<w&&abs(N.y)<.7)al=mix(al,mc.rgb*.12,.006/w);}
 else if(ty==12){float uu=abs(N.x)>.7?P.z:P.x;vec2 j=abs(vec2(uu,P.y)/3.2-floor(vec2(uu,P.y)/3.2+.5))*3.2;float w=max(px*.7,.006);if(min(j.x,j.y)<w&&abs(N.y)<.7)al=mix(al,al*.45,.006/w);}/* plain matte panel, 3.2 m joints */
 else if(ty==13){vec2 g=vec2(P.x-7.975,P.z+26.4)/1.2,j=abs(g-floor(g+.5))*1.2;float w=max(px*.7,.005);if(min(j.x,j.y)<w&&abs(N.y)>.7)al=mix(al,al*.6,.005/w);}/* satin reception floor, 1.2 m tiles */
${mode==='MAIN'&&Q.saa?` ro=sqrt(sqrt(min(ro*ro*ro*ro+kv,1.)));
`:''} float nv=max(dot(N,Vw),1e-3),a2=ro*ro;vec3 R=reflect(-Vw,N);vec4 c=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(c.x*c.x,exp2(-9.28*nv))*c.x+c.y;vec2 AB=vec2(-1.04,1.04)*a4+c.zw;vec3 sp=f0*AB.x+AB.y;
 float ao=1.;
#ifdef MAIN
 ao=mix(1.,texture(uAO,gl_FragCoord.xy/uRes).r,uAOk);
#endif
 bool lob=P.z<-19.46&&P.x>4.61&&P.y<5.65;vec3 dif=vec3(0.),spc=vec3(0.);
 if(lob){for(int i=0;i<3;i++){vec2 e=rect(P,N,R,T,a2,sg,uBo[i],uBu[i],uBv[i]);dif+=uBe[i]*e.x;spc+=min(uBe[i],vec3(9.))*e.y;}dif*=uLob;spc*=uLob;}
 else{float s0=1.,s1=1.;
#ifdef MAIN
  s0=shd(uS0,uM0,P,N,.011);s1=shd(uS1,uM1,P,N,.011);
#endif
  for(int i=0;i<NL;i++){vec2 e=rect(P,N,R,T,a2,sg,uLo[i],uLu[i],uLv[i]);float s=i==0?s0:i==1?s1:1.;dif+=uLe[i]*e.x*s;spc+=uLe[i]*e.y*mix(s,1.,.5);}
  if(P.z<-18.&&P.z>-19.6){vec2 e=rect(P,N,R,T,a2,sg,uBo[2],uBu[2],uBv[2]);dif+=uBe[2]*e.x*uLob;}}
 dif=dif*mix(ao,1.,.35)+envs(P,N,1.)*ao;
 vec3 ev;
#ifdef MAIN
 if(ty==4&&lob){vec2 uv=gl_FragCoord.xy/uRes;float l=1.1+ro*3.;ev=textureLod(uRef,uv,l).rgb*.5+(textureLod(uRef,uv+vec2(0.,.006),l+.8).rgb+textureLod(uRef,uv-vec2(0.,.006),l+.8).rgb)*.25;ev=mix(ev,envs(P,R,.5),lob?1.:0.);spc=vec3(0.);if(!lob)al*=.30;}/* diffuse level matched to Render V3 by measured pixels; the reference hides its light panels in the polished floor */
 else
#endif
 {if(sg>0.){ev=vec3(0.);float ws=0.;for(int i=0;i<TAPS;i++){float x=(float(i)-float(TAPS-1)*.5)/(float(TAPS)*.5)*1.6,w=exp(-x*x*.7);vec3 n=normalize(N+T*(x*sg));ev+=envs(P,reflect(-Vw,n),max(ro,.2))*w;ws+=w;}ev/=ws;}else ev=envs(P,R,ro);}
 float so=clamp(pow(nv+ao,exp2(-16.*ro-1.))-1.+ao,0.,1.);
 vec3 col=al*dif+(ev*so+spc*mix(so,1.,.4))*sp;
 if(ty==10)col+=mc.rgb*vec3(1.2,1.15,1.6)*uE.z;
 if(ty==9&&uE.w>0.&&abs(N.y)<.95){float s=min(abs(abs(Q.x)-1.716),abs(Q.x)),w=max(px,.010);bool on=Q.y>(abs(Q.x)<.4?3.5:4.95);if(on)col+=vec3(.35,.72,1.9)*3.2*uE.w*(smoothstep(w*1.6,0.,s)+.16*exp(-s*9.));}
 o=vec4(min(col,vec3(4.5)),1.);/* cap highlights so thin bright edges resolve cleanly under MSAA */}`;
const FBG=H+NOISE+SKY+EXT+'in vec2 v;uniform mat4 uIV;uniform vec4 uPj;out vec4 o;void main(){vec2 n=v*2.-1.;o=vec4(ext(normalize(mat3(uIV)*vec3((n-uPj.zw)*uPj.xy,-1.))),1.);}';
const FGL=H+`in vec3 vP,vO,vN,vT;flat in vec2 vM;uniform samplerCube uProbe;uniform vec3 uEye;out vec4 o;void main(){vec3 V=normalize(uEye-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float F=min(1.,(.04+.96*pow(1.-max(dot(N,V),0.),5.))*1.5);vec3 R=reflect(-V,N);vec3 a=(vec3(11.5,9.55,60.)-vP)/R,b=(vec3(-11.5,0.,-27.5)-vP)/R,t=max(a,b);R=vP+R*min(t.x,min(t.y,t.z))-vec3(.3,3.1,-11.5);vec3 c=min(textureLod(uProbe,R,.6).rgb,vec3(1.1));o=vec4(c*F,1.-(1.-F)*.955);}`;
/* skyline matte, baked once: towers, then harbour water with 32 rough reflection taps */
const VSK=H+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aC;layout(location=2)in vec3 aH;layout(location=3)in float aK;uniform mat4 uVP;out vec3 p,n;flat out vec3 q;void main(){vec3 s=abs(aP)*step(abs(aP.yzx),abs(aP))*step(abs(aP.zxy),abs(aP));p=aC+aP*aH;n=vec3(0.);q=vec3(aC.y+aH.y,aK,float(gl_InstanceID));gl_Position=uVP*vec4(p,1.);}`;
const FSK=H+NOISE+`in vec3 p,n;flat in vec3 q;uniform vec3 uEye;out vec4 o;void main(){vec3 N=normalize(cross(dFdx(p),dFdy(p)));if(dot(N,uEye-p)<0.)N=-N;float dist=distance(p,uEye);int id=int(q.z)*7+31;vec3 hz=vec3(.42,.36,.34);float hk=1.-exp(-dist/6500.);if(q.y>.5){o=vec4(sqrt(mix(vec3(.02,.022,.027),hz,hk)/1.6),1.);return;}
 if(abs(N.y)>.5){o=vec4(sqrt(mix(vec3(.03,.04,.06),vec3(.42,.46,.54),hk)/1.6),1.);return;}
 float h1=hashf(ivec3(id,1,7)),h2=hashf(ivec3(id,2,7)),h3=hashf(ivec3(id,3,7)),u=abs(N.x)>.5?p.z:p.x,wu=1.3+1.5*h1,wv=3.3+.5*h2;int cu=int(floor(u/wu)),cv=int(floor(p.y/wv));float fu=fract(u/wu),fv=fract(p.y/wv);bool win=h3>.6?fv>.3:(fu>.14&&fu<.86&&fv>.26&&fv<.84);
 float rf=.5+.5*smoothstep(0.,1.,p.y/max(q.x,1.));vec3 gl=mix(vec3(.02,.03,.048),vec3(.085,.125,.195),rf*(N.x>.5?1.15:.8)),c=win?gl:gl*.45+vec3(.012,.015,.022)*(1.+h1);float fl=hashf(ivec3(id,cv,11)),ce=hashf(ivec3(id*31+cu,cv,13)),pr=.08+.22*h2+(fl>.9?.45:0.);if(p.y>q.x-wv*1.2)pr=0.;
 if(win&&ce<pr){float k=.35+.75*hashf(ivec3(cu,cv,id));c+=mix(vec3(1.,.7,.4),vec3(.95,.92,.85),hashf(ivec3(id,cu/3,cv)))*(k*.62);}o=vec4(sqrt(mix(c,hz,hk)/1.6),1.);}`;
const FSB=H+NOISE+SKY+'in vec2 v;uniform vec3 uX,uZ;out vec4 o;void main(){vec2 n=v*2.-1.;o=vec4(sqrt(sky(normalize(uZ+uX*n.x+vec3(0.,1.,0.)*n.y))*.62/1.6),0.);}';
const FWT=H+NOISE+`in vec2 v;uniform sampler2D uXZ,uXX,uMe;uniform vec3 uX,uZ;out vec4 o;vec4 ab(vec3 d){return -d.z>=-d.x?textureLod(uXZ,vec2(d.x,d.y)/-d.z*.5+.5,0.):textureLod(uXX,vec2(-d.z,d.y)/-d.x*.5+.5,0.);}
void main(){vec2 n=v*2.-1.;vec3 d=normalize(uZ+uX*n.x+vec3(0.,1.,0.)*n.y);vec4 a=texture(uMe,v);if(d.y>-.0031||a.a>.5){o=vec4(a.rgb,1.);return;}float t=-8./d.y;vec3 p=d*t,s=vec3(0.);float j=ign(gl_FragCoord.xy);
 for(int i=0;i<32;i++){float f=(float(i)+j)/32.,g=fract(float(i)*.618+j);vec3 q=p+d*t*(f-.5)*.02;vec3 w=vec3(vnoise(vec3(q.x*.35,q.z*.12,1.))-.5+(g-.5)*.12,20.,vnoise(vec3(q.x*.30,q.z*.14,5.))-.5+(f-.5)*.5);vec3 r=reflect(d,normalize(w));r.y=abs(r.y)+.002;vec3 c=ab(r).rgb;s+=c*c*1.6;}
 s/=32.;float F=.03+.97*pow(1.-clamp(-d.y,0.,1.),5.);o=vec4(sqrt((s*F+vec3(.0025,.0045,.0075))/1.6),1.);}`;
const FPF=H+`in vec2 v;uniform samplerCube uS;uniform vec3 uX,uY,uZ;uniform float uR;out vec4 o;float rad(uint b){b=(b<<16)|(b>>16);b=((b&0x55555555u)<<1)|((b&0xAAAAAAAAu)>>1);b=((b&0x33333333u)<<2)|((b&0xCCCCCCCCu)>>2);b=((b&0x0F0F0F0Fu)<<4)|((b&0xF0F0F0F0u)>>4);b=((b&0x00FF00FFu)<<8)|((b&0xFF00FF00u)>>8);return float(b)*2.3283064e-10;}
void main(){vec2 n=v*2.-1.;vec3 N=normalize(uZ+uX*n.x+uY*n.y);if(uR<.01){o=vec4(min(textureLod(uS,N,0.).rgb,vec3(30.)),1.);return;}vec3 a=abs(N.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),X=normalize(cross(a,N)),Y=cross(N,X),s=vec3(0.);float w=0.,al=uR*uR;for(uint i=0u;i<64u;i++){vec2 e=vec2((float(i)+.5)/64.,rad(i));float ph=6.2831853*e.x,ct=sqrt((1.-e.y)/(1.+(al*al-1.)*e.y)),st=sqrt(1.-ct*ct);vec3 h=X*(cos(ph)*st)+Y*(sin(ph)*st)+N*ct,l=reflect(-N,h);float nl=dot(N,l);if(nl>0.){float D=al*al/(3.14159*pow(ct*ct*(al*al-1.)+1.,2.)),lod=.5*log2(256.*256.*6./(4.*3.14159)/(64.*D*.25+1e-4));s+=min(textureLod(uS,l,clamp(lod+.5,0.,7.)).rgb,vec3(30.))*nl;w+=nl;}}o=vec4(s/w,1.);}`;
const FAO=H+NOISE+`in vec2 v;uniform sampler2D uD;uniform vec4 uPj;uniform vec2 uNF,uPx;out vec4 o;float lz(vec2 u){float d=textureLod(uD,u,0.).r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-d*(uNF.y-uNF.x));}vec3 vp(vec2 u){float z=lz(u);return vec3((u*2.-1.-uPj.zw)*uPj.xy*z,-z);}
void main(){vec3 p=vp(v);if(-p.z>45.){o=vec4(1.);return;}vec3 r=vp(v+vec2(uPx.x,0.))-p,l=p-vp(v-vec2(uPx.x,0.)),u=vp(v+vec2(0.,uPx.y))-p,d=p-vp(v-vec2(0.,uPx.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));float a=ign(gl_FragCoord.xy)*6.2832,oc=0.;
 vec3 t=normalize(cross(abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),n)),b=cross(n,t);for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,ph=float(i)*2.39996+a,z=sqrt(1.-f*.96),s=sqrt(1.-z*z),R=i%2==0?.22:.75;R*=mix(.25,1.,fract(float(i)*.618+a));vec3 q=p+(t*(cos(ph)*s)+b*(sin(ph)*s)+n*z)*R+n*.012;vec2 c=(q.xy/uPj.xy/-q.z+uPj.zw)*.5+.5;float w=lz(c);oc+=step(w,-q.z-.006)*smoothstep(R*2.2,R*.6,abs(-p.z-w));}o=vec4(pow(clamp(1.-oc/14.*1.25,0.,1.),1.35));}`;
const FAB=H+`in vec2 v;uniform sampler2D uT,uD;uniform vec2 uPx,uNF;out vec4 o;float lz(vec2 u){float d=textureLod(uD,u,0.).r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-d*(uNF.y-uNF.x));}void main(){float z=lz(v),s=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 u=v+vec2(x,y)*uPx;float k=exp(-abs(lz(u)-z)*14./(1.+z*.12));s+=texture(uT,u).r*k;w+=k;}o=vec4(s/w);}`;
const FBR=H+`in vec2 v;uniform sampler2D uT;uniform vec2 uPx;uniform float uMd;out vec4 o;void main(){vec3 s=vec3(0.);if(uMd<.5){for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec3 c=texture(uT,v+(vec2(x,y)*2.-1.)*uPx).rgb;float l=dot(c,vec3(.2126,.7152,.0722));if(l>1.2)s+=min(c*((l-1.2)/l),vec3(14.));}o=vec4(s*.25,1.);return;}float w=0.;for(int k=-6;k<=6;k++){float f=float(k)*2.,g=exp(-f*f/60.);s+=texture(uT,v+uPx*f*.95).rgb*g;w+=g;}o=vec4(s/w,1.);}`;
const FTM=H+NOISE+`in vec2 v;uniform sampler2D uT,uB;uniform float uEx,uFd;out vec4 o;void main(){vec3 c=texture(uT,v).rgb+texture(uB,v).rgb*.14;c*=uEx;vec2 q=v-.5;c*=1.-.45*dot(q,q);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(ign(gl_FragCoord.xy)-.5)/255.;o=vec4(c*uFd,1.);}`;
/* ------------------------------------------------------------------ engine */
class Engine{
 constructor(cv,quality,saa){this.cv=cv;const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL2 is not available');
  this.hf=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');const di=gl.getExtension('WEBGL_debug_renderer_info');this.gpu=di?gl.getParameter(di.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  this.low=quality==='low';this.Q=this.low?{lights:6,lite:3,taps:3,ext:1024,sm:1024,aa:4,ao:false,ref:.5,probe:128}:{lights:9,lite:4,taps:7,ext:2048,sm:2048,aa:4,ao:true,ref:.5,probe:256,saa:!!saa};
  this.F=this.hf?[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT]:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE];this.items=[];this.stats={tris:0,draws:0};this.lk=new Float32Array(9).fill(1);this.lob=1;this.w=this.h=0;this.exposure=1.05;this.fade=1;
  this.dummy=this.tex(1,1,[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],gl.NEAREST,new Uint8Array([255,255,255,255]))}
 prog(v,f){const gl=this.gl,p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);p['s'+t]=h}gl.linkProgram(p);return p}
 fin(p){const gl=this.gl;if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('Shader: '+(gl.getShaderInfoLog(p['s'+gl.VERTEX_SHADER])||gl.getShaderInfoLog(p['s'+gl.FRAGMENT_SHADER])||gl.getProgramInfoLog(p)));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)-1;i>=0;i--){const a=gl.getActiveUniform(p,i),n=a.name.replace('[0]','');u[n]=gl.getUniformLocation(p,a.name)}p.u=u;return p}
 tex(w,h,f,filt,data=null,mips=false){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,f[0],w,h,0,f[1],f[2],data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:filt);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filt);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);t.w=w;t.h=h;return t}
 fbo(c,d,drb){const gl=this.gl,f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(c)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);if(d)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0);if(drb)gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,drb);if(!c){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}return f}
 rb(w,h,f,s=0){const gl=this.gl,r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);s?gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,f,w,h):gl.renderbufferStorage(gl.RENDERBUFFER,f,w,h);return r}
 mesh(m,dyn=false){const gl=this.gl,n=m.n,b=new ArrayBuffer(n*24),f=new Float32Array(b),y=new Int8Array(b),u=new Uint8Array(b);let c=[1e9,1e9,1e9],d=[-1e9,-1e9,-1e9];for(let i=0;i<n;i++){for(let k=0;k<3;k++){const q=f[i*6+k]=m.p[i*3+k];if(q<c[k])c[k]=q;if(q>d[k])d[k]=q}for(let k=0;k<8;k++)y[i*24+12+k]=m.a[i*12+k];u[i*24+20]=m.a[i*12+8];u[i*24+21]=m.a[i*12+9]}
  const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,b,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);const ix=n>65535?new Uint32Array(m.i):new Uint16Array(m.i);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.BYTE,true,24,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.BYTE,true,24,16);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,false,24,20);gl.bindVertexArray(null);
  const ce=V.mul(V.add(c,d),.5);return{vao,vb,n:m.i.length,t:n>65535?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,c:ce,r:V.len(V.sub(d,ce)),lo:c,hi:d,buf:b}}
 add(name,mesh,o={}){const it=Object.assign({name,mesh,W:M.id(),E:[1,0,0,0],on:true,glass:false,shadow:false,probe:false,mirror:true},o);this.items.push(it);return it}
 use(p){this.gl.useProgram(p);this.p=p;return p.u}
 bind(u,n,t,target){const gl=this.gl;gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(target||gl.TEXTURE_2D,t);if(u)gl.uniform1i(u,n)}
 quad(){this.gl.bindVertexArray(this.evao);this.gl.drawArrays(this.gl.TRIANGLES,0,3)}
 /* compile everything without waiting, so the driver can work in parallel */
 compile(){const Q=this.Q,P=this.P={main:this.prog(VS,FS('MAIN',Q)),lite:this.prog(VS,FS('LITE',Q)),prb:this.prog(VS,FS('PROBE',Q)),dep:this.prog(VD,FD),bg:this.prog(FSQ,FBG),gls:this.prog(VS,FGL),sky:this.prog(VSK,FSK),skb:this.prog(FSQ,FSB),wat:this.prog(FSQ,FWT),pre:this.prog(FSQ,FPF),br:this.prog(FSQ,FBR),tm:this.prog(FSQ,FTM)};if(Q.ao){P.ao=this.prog(FSQ,FAO);P.ab=this.prog(FSQ,FAB)}this.evao=this.gl.createVertexArray()}
 async ready(){const gl=this.gl,x=gl.getExtension('KHR_parallel_shader_compile'),L=Object.values(this.P);if(x)while(!L.every(p=>gl.getProgramParameter(p,x.COMPLETION_STATUS_KHR)))await new Promise(r=>setTimeout(r,16));for(const p of L)this.fin(p)}
 materials(m){const n=64,c=new Float32Array(n*4),t=new Int32Array(n);m.forEach((q,i)=>{t[i]=q[0];c.set(q.slice(1,5),i*4)});this.mc=c;this.mt=t}
 lights(L){const f=(a,k)=>new Float32Array(a.flatMap(l=>l.slice(k,k+3))),P=[8,9,10,14,15,13,11,12,16].map(i=>L[i]),B=L.slice(5,8);/* panels sorted by importance: exhibits L and R, C1, robots A and B, centre, right, left, uplight */this.L={o:f(P,0),u:f(P,3),v:f(P,6),e:f(P,9)};this.B={o:f(B,0),u:f(B,3),v:f(B,6),e:f(B,9)};this.le=new Float32Array(27);
  const gl=this.gl,s=this.Q.sm,mk=(e,a,fx)=>{const d=V.norm(V.sub(a,e)),vp=M.mul(M.proj(fx,fx,1.2,14),M.view(e,d)),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,s,s,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);return{vp,t,f:this.fbo(null,t)}};
  this.S=[mk([-3.3,6.7,-6.2],[-3.4,.4,-9.4],.95),mk([3.6,6.7,-6.2],[3.6,.4,-9.4],.95)]}
 common(u,eye){const gl=this.gl,L=this.L,B=this.B;gl.uniform4fv(u.uMc,this.mc);gl.uniform1iv(u.uMt,this.mt);gl.uniform3fv(u.uEye,eye);for(let i=0;i<27;i++)this.le[i]=L.e[i]*this.lk[i/3|0];gl.uniform3fv(u.uLo,L.o);gl.uniform3fv(u.uLu,L.u);gl.uniform3fv(u.uLv,L.v);gl.uniform3fv(u.uLe,this.le);gl.uniform3fv(u.uBo,B.o);gl.uniform3fv(u.uBu,B.u);gl.uniform3fv(u.uBv,B.v);gl.uniform3fv(u.uBe,B.e);if(u.uLob)gl.uniform1f(u.uLob,this.lob);if(u.uTime)gl.uniform1f(u.uTime,this.time||0)}
 vis(it,vp){const c=M.pt(it.W,it.mesh.c),s=Math.hypot(it.W[0],it.W[1],it.W[2]),r=it.mesh.r*Math.max(1,s,Math.hypot(it.W[4],it.W[5],it.W[6])),x=vp[0]*c[0]+vp[4]*c[1]+vp[8]*c[2]+vp[12],y=vp[1]*c[0]+vp[5]*c[1]+vp[9]*c[2]+vp[13],w=vp[3]*c[0]+vp[7]*c[1]+vp[11]*c[2]+vp[15],kx=Math.hypot(vp[0],vp[4],vp[8])+1,ky=Math.hypot(vp[1],vp[5],vp[9])+1;return w>-r&&Math.abs(x)<w+r*kx&&Math.abs(y)<w+r*ky}
 draw(u,vp,flt){const gl=this.gl;gl.uniformMatrix4fv(u.uVP,false,vp);for(const it of this.items){if(!it.on||!flt(it)||!this.vis(it,vp))continue;gl.uniformMatrix4fv(u.uW,false,it.W);if(u.uE)gl.uniform4fv(u.uE,it.E);gl.bindVertexArray(it.mesh.vao);gl.drawElements(gl.TRIANGLES,it.mesh.n,it.mesh.t,0);this.stats.draws++;this.stats.tris+=it.mesh.n/3}}
 /* one-time bakes: skyline matte and environment probe */
 bake(sky){const gl=this.gl,E=this.Q.ext,rgba=[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],eye=[0,3,0],faces=[[[1,0,0],[0,0,-1]],[[0,0,-1],[-1,0,0]]];
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);const cb=gl.createBuffer(),q=[];for(let f=0;f<3;f++)for(const s of[-1,1]){const g=(a,b)=>{const p=[0,0,0];p[f]=s;p[(f+1)%3]=a;p[(f+2)%3]=b;return p};q.push(...g(-1,-1),...g(1,-1),...g(1,1),...g(-1,-1),...g(1,1),...g(-1,1))}gl.bindBuffer(gl.ARRAY_BUFFER,cb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(q),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,sky,gl.STATIC_DRAW);for(const[l,n,o]of[[1,3,0],[2,3,12],[3,1,24]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,28,o);gl.vertexAttribDivisor(l,1)}
  const SS=2,big=E*SS,A=faces.map(([x,z])=>{const c=this.rb(big,big,gl.RGBA8),d=this.rb(big,big,gl.DEPTH_COMPONENT24),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);gl.viewport(0,0,big,big);gl.clear(gl.DEPTH_BUFFER_BIT);
   gl.disable(gl.DEPTH_TEST);let u=this.use(this.P.skb);gl.uniform3fv(u.uX,x);gl.uniform3fv(u.uZ,z);this.quad();gl.enable(gl.DEPTH_TEST);gl.depthMask(true);u=this.use(this.P.sky);gl.uniformMatrix4fv(u.uVP,false,M.mul(M.proj(1,1,20,4000),M.view(eye,z)));gl.uniform3fv(u.uEye,eye);gl.bindVertexArray(vao);gl.drawArraysInstanced(gl.TRIANGLES,0,36,sky.length/7);
   const t=this.tex(E,E,rgba,gl.LINEAR),g=this.fbo(t);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,g);gl.blitFramebuffer(0,0,big,big,0,0,E,E,gl.COLOR_BUFFER_BIT,gl.LINEAR);gl.deleteFramebuffer(f);gl.deleteRenderbuffer(c);gl.deleteRenderbuffer(d);return t});
  gl.disable(gl.DEPTH_TEST);this.X=faces.map(([x,z],i)=>{const t=this.tex(E,E,rgba,gl.LINEAR);this.fbo(t);gl.viewport(0,0,E,E);const u=this.use(this.P.wat);gl.uniform3fv(u.uX,x);gl.uniform3fv(u.uZ,z);this.bind(u.uXZ,0,A[0]);this.bind(u.uXX,1,A[1]);this.bind(u.uMe,2,A[i]);this.quad();return t});A.forEach(t=>gl.deleteTexture(t));
  /* probe */
  const S=this.Q.probe,cube=(mip)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_CUBE_MAP,t);gl.texStorage2D(gl.TEXTURE_CUBE_MAP,mip,this.F[0],S,S);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t},raw=cube(Math.log2(S)+1),out=cube(6),pc=[.3,3.1,-11.5];
  const CF=[[[0,0,-1],[0,-1,0],[1,0,0]],[[0,0,1],[0,-1,0],[-1,0,0]],[[1,0,0],[0,0,1],[0,1,0]],[[1,0,0],[0,0,-1],[0,-1,0]],[[1,0,0],[0,-1,0],[0,0,1]],[[-1,0,0],[0,-1,0],[0,0,-1]]],fb=gl.createFramebuffer(),db=this.rb(S,S,gl.DEPTH_COMPONENT24);
  CF.forEach(([x,y,z],i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,raw,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,db);gl.viewport(0,0,S,S);const zn=V.mul(z,-1),vw=new Float32Array([x[0],y[0],zn[0],0,x[1],y[1],zn[1],0,x[2],y[2],zn[2],0,-V.dot(x,pc),-V.dot(y,pc),-V.dot(zn,pc),1]);
   gl.disable(gl.DEPTH_TEST);let u=this.use(this.P.bg);gl.uniformMatrix4fv(u.uIV,false,M.cols(x,y,zn,[0,0,0]));gl.uniform4f(u.uPj,1,1,0,0);this.bind(u.uXZ,0,this.X[0]);this.bind(u.uXX,1,this.X[1]);this.quad();gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);u=this.use(this.P.prb);this.common(u,pc);this.draw(u,M.mul(M.proj(1,1,.1,120),vw),it=>it.probe)});
  gl.bindTexture(gl.TEXTURE_CUBE_MAP,raw);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.disable(gl.DEPTH_TEST);const u=this.use(this.P.pre);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,null);for(let m=0;m<6;m++)CF.forEach(([x,y,z],i)=>{gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,out,m);gl.viewport(0,0,S>>m,S>>m);this.bind(u.uS,0,raw,gl.TEXTURE_CUBE_MAP);gl.uniform3fv(u.uX,x);gl.uniform3fv(u.uY,y);gl.uniform3fv(u.uZ,z);gl.uniform1f(u.uR,m/5);this.quad()});
  gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(db);gl.deleteTexture(raw);this.probe=out}
 resize(w,h){if(w===this.w&&h===this.h)return;const gl=this.gl,o=this.R;if(o){for(const t of o.tx)gl.deleteTexture(t);for(const f of o.fb)gl.deleteFramebuffer(f);for(const r of o.rb)gl.deleteRenderbuffer(r)}this.w=w;this.h=h;this.cv.width=w;this.cv.height=h;const R=this.R={tx:[],fb:[],rb:[]},F=this.F,T=(...a)=>{const t=this.tex(...a);R.tx.push(t);return t},B=(...a)=>{const f=this.fbo(...a);R.fb.push(f);return f},K=(...a)=>{const r=this.rb(...a);R.rb.push(r);return r};
  const mx=gl.getInternalformatParameter(gl.RENDERBUFFER,F[0],gl.SAMPLES),s=Math.min(this.Q.aa,mx&&mx.length?mx[0]:0),c=K(w,h,F[0],s),d=K(w,h,gl.DEPTH_COMPONENT24,s);R.ms=gl.createFramebuffer();R.fb.push(R.ms);gl.bindFramebuffer(gl.FRAMEBUFFER,R.ms);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
  R.hdr=T(w,h,F,gl.LINEAR);R.hf=B(R.hdr);const hw=Math.max(2,w>>1),hh=Math.max(2,h>>1);
  if(this.Q.ao){const dt=[gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT],r8=[gl.R8,gl.RED,gl.UNSIGNED_BYTE];R.d=T(hw,hh,dt,gl.NEAREST);R.df=B(null,R.d);R.a=T(hw,hh,r8,gl.LINEAR);R.af=B(R.a);R.b=T(hw,hh,r8,gl.LINEAR);R.bf=B(R.b)}
  const rw=Math.max(2,w*this.Q.ref|0),rh=Math.max(2,h*this.Q.ref|0);R.r=T(rw,rh,F,gl.LINEAR,null,true);R.rf=B(R.r,null,K(rw,rh,gl.DEPTH_COMPONENT24));const qw=Math.max(2,w>>2),qh=Math.max(2,h>>2);R.b0=T(qw,qh,F,gl.LINEAR);R.b0f=B(R.b0);R.b1=T(qw,qh,F,gl.LINEAR);R.b1f=B(R.b1)}
 render(cam,time){const gl=this.gl,R=this.R,w=this.w,h=this.h,P=this.P;this.time=time;this.stats.tris=this.stats.draws=0;const near=.12,far=140,vw=M.view(cam.p,cam.f),pj=M.proj(cam.tx,cam.ty,near,far,cam.sx,cam.sy),vp=M.mul(pj,vw),iv=M.inv(vw),UPJ=[cam.tx,cam.ty,cam.sx,cam.sy];this.vp=vp;
  gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);let u=this.use(P.dep);
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);for(const s of this.S){gl.bindFramebuffer(gl.FRAMEBUFFER,s.f);gl.viewport(0,0,this.Q.sm,this.Q.sm);gl.clear(gl.DEPTH_BUFFER_BIT);this.draw(u,s.vp,it=>it.shadow)}gl.disable(gl.POLYGON_OFFSET_FILL);
  if(this.Q.ao){gl.bindFramebuffer(gl.FRAMEBUFFER,R.df);gl.viewport(0,0,R.d.w,R.d.h);gl.clear(gl.DEPTH_BUFFER_BIT);this.draw(u,vp,it=>!it.glass);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,R.af);u=this.use(P.ao);this.bind(u.uD,0,R.d);gl.uniform4fv(u.uPj,UPJ);gl.uniform2f(u.uNF,near,far);gl.uniform2f(u.uPx,1/R.d.w,1/R.d.h);this.quad();gl.bindFramebuffer(gl.FRAMEBUFFER,R.bf);u=this.use(P.ab);this.bind(u.uT,0,R.a);this.bind(u.uD,1,R.d);gl.uniform2f(u.uPx,1/R.d.w,1/R.d.h);gl.uniform2f(u.uNF,near,far);this.quad();gl.enable(gl.DEPTH_TEST)}
  const bg=(vm,f,W,H2)=>{const u=this.use(P.bg);gl.depthMask(false);gl.uniformMatrix4fv(u.uIV,false,vm);gl.uniform4fv(u.uPj,UPJ);this.bind(u.uXZ,0,this.X[0]);this.bind(u.uXX,1,this.X[1]);this.quad();gl.depthMask(true)};
  /* floor mirror */
  const mir=new Float32Array([1,0,0,0,0,-1,0,0,0,0,1,0,0,0,0,1]),mvw=M.mul(vw,mir),mvp=M.mul(pj,mvw);gl.bindFramebuffer(gl.FRAMEBUFFER,R.rf);gl.viewport(0,0,R.r.w,R.r.h);gl.clear(gl.DEPTH_BUFFER_BIT);u=this.use(P.lite);this.common(u,[cam.p[0],-cam.p[1],cam.p[2]]);this.bind(u.uProbe,0,this.probe,gl.TEXTURE_CUBE_MAP);this.draw(u,mvp,it=>it.mirror&&!it.glass);bg(M.mul(mir,iv));gl.bindTexture(gl.TEXTURE_2D,R.r);gl.generateMipmap(gl.TEXTURE_2D);
  /* camera */
  gl.bindFramebuffer(gl.FRAMEBUFFER,R.ms);gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);u=this.use(P.main);this.common(u,cam.p);this.bind(u.uProbe,0,this.probe,gl.TEXTURE_CUBE_MAP);this.bind(u.uAO,1,this.Q.ao?R.b:this.dummy);this.bind(u.uRef,2,R.r);this.bind(u.uS0,3,this.S[0].t);this.bind(u.uS1,4,this.S[1].t);gl.uniformMatrix4fv(u.uM0,false,this.S[0].vp);gl.uniformMatrix4fv(u.uM1,false,this.S[1].vp);gl.uniform2f(u.uRes,w,h);gl.uniform1f(u.uAOk,this.Q.ao?1:0);this.draw(u,vp,it=>!it.glass);bg(iv);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);u=this.use(P.gls);gl.uniform3fv(u.uEye,cam.p);this.bind(u.uProbe,0,this.probe,gl.TEXTURE_CUBE_MAP);this.draw(u,vp,it=>it.glass);gl.disable(gl.BLEND);gl.depthMask(true);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.hf);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
  gl.disable(gl.DEPTH_TEST);const pass=(f,t,W,H2,md,x,y)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,W,H2);const u=this.use(P.br);this.bind(u.uT,0,t);gl.uniform1f(u.uMd,md);gl.uniform2f(u.uPx,x,y);this.quad()},qw=R.b0.w,qh=R.b0.h;pass(R.b0f,R.hdr,qw,qh,0,1/w,1/h);pass(R.b1f,R.b0,qw,qh,1,1/qw,0);pass(R.b0f,R.b1,qw,qh,1,0,1/qh);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);u=this.use(P.tm);this.bind(u.uT,0,R.hdr);this.bind(u.uB,1,R.b0);gl.uniform1f(u.uEx,this.exposure);gl.uniform1f(u.uFd,this.fade);this.quad()}
}
window.RU={V,M,Mesh,Engine};
})();
