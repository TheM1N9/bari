import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {V,clamp} from './solve.js'
const {sin,cos,PI,sqrt,max,min,pow,abs}=Math
let seed=9137
export const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const jit=a=>(rnd()-.5)*2*a,mix=(a,b,t)=>a+(b-a)*t,hex=c=>new T.Color(c),pick=a=>a[rnd()*a.length|0]
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`

// One material for every feather: barbs, shaft, dark centre stripe, split tips and structural colour.
export const feather=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,side:T.DoubleSide,envMapIntensity:.8})
feather.onBeforeCompile=s=>{
 s.vertexShader='attribute vec3 tip;attribute vec4 fx;varying vec3 vTip;varying vec4 vFx;varying vec2 vF;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTip=tip;vFx=fx;vF=uv;')
 s.fragmentShader=NOISE+'\nvarying vec3 vTip;varying vec4 vFx;varying vec2 vF;\n'+s.fragmentShader
 .replace('#include <color_fragment>',`
  float ax=abs(vF.x),ly=vF.y,sd=vFx.z*91.;
  float barb=vn(vec2((ly-ax*.10)*170.+sd,vF.x*2.5+sd));
  float clump=vn(vec2((ly-ax*.13)*30.+sd*3.,floor(vF.x*.5+.5)*7.+sd));
  float edge=mix(1.,.42+.62*clump,vFx.w*smoothstep(.12,.9,ly));
  if(ax>edge)discard;
  vec3 fc=mix(diffuseColor.rgb,vTip,smoothstep(.12,.86,ly+(barb-.5)*.16));
  float stripe=vFx.x*(1.-smoothstep(.10,.44,ax+.16*(barb-.5)))*(1.-smoothstep(.55,.95,ly)*.75);
  fc=mix(fc,vec3(.012,.010,.012),stripe);
  fc*=.70+.55*barb;fc*=mix(.34,1.08,smoothstep(.0,.55,ly));
  fc+=vec3(.05,.042,.03)*(1.-smoothstep(.015,.07,ax))*(1.-ly);
  fc*=1.-.32*smoothstep(.55,1.,ax/edge);
  diffuseColor.rgb=fc;`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.66,.36,vFx.y)+.12*(barb-.5);')
 .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
  float nv=abs(dot(normal,normalize(vViewPosition)));
  vec3 iris=mix(vec3(.05,.10,.34),vec3(.02,.42,.33),smoothstep(.15,.75,nv+.18*(vn(vec2(sd,ly*3.))-.5)));
  material.specularColor=mix(material.specularColor,iris*1.25+.03,vFx.y);
  material.diffuseColor+=iris*vFx.y*.055*smoothstep(.1,.8,ly);`)
}
const horn=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.46,clearcoat:.25,clearcoatRoughness:.5,...o})
const skinMat=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.44,clearcoat:.35,clearcoatRoughness:.42,sheen:.4,sheenColor:hex(0xff5038)})
skinMat.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;')
 s.fragmentShader=NOISE+'\nvarying vec3 vO;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float pap=vn(vO.xy*620.)*.6+vn(vO.zy*540.+7.)*.4;diffuseColor.rgb*=.62+.62*pap;')
 .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n vec3 gp=vec3(dFdx(pap),dFdy(pap),0.);normal=normalize(normal-gp*.55);')
}
const dark=new T.MeshStandardMaterial({vertexColors:true,roughness:.95})
const paint=(g,c,v=.12)=>{const C=hex(c),a=[];for(let i=0;i<g.attributes.position.count;i++){const f=1+jit(v);a.push(C.r*f,C.g*f,C.b*f)}g.setAttribute('color',new T.Float32BufferAttribute(a,3));return g}
const mesh=(p,g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;p.add(o);return o}
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}

class Plumes{
 constructor(){this.p=[];this.q=[];this.c=[];this.t=[];this.f=[];this.u=[];this.i=[]}
 // path and side give the shaft and width direction; b is an optional second pose for a morph.
 add(path,side,w,c0,c1,{stripe=0,gloss=0,fray=.8,n=7,round=.6,b,sideB,cup=.22}={}){
  const start=this.p.length/3,A=hex(c0),B=hex(c1),s=rnd(),f=.82+.36*rnd()
  const lay=(out,path,side)=>{for(let j=0;j<=n;j++){
   const t=j/n,v=path(t),d=path(min(1,t+.02)).sub(path(max(0,t-.02))).normalize(),a=(typeof side==='function'?side(t):side.clone())
   a.addScaledVector(d,-a.dot(d)).normalize();const nr=d.cross(a).normalize()
   const wd=w*max(.03,pow(sin(PI*min(1,.10+.90*pow(t,.86))),round))
   for(let k=-1;k<=1;k++){const q=v.clone().addScaledVector(a,wd*k).addScaledVector(nr,k?-wd*cup:0);out.push(q.x,q.y,q.z)}
  }}
  lay(this.p,path,side);lay(this.q,b||path,sideB||side)
  for(let j=0;j<=n;j++)for(let k=-1;k<=1;k++){this.c.push(A.r*f,A.g*f,A.b*f);this.t.push(B.r*f,B.g*f,B.b*f);this.f.push(stripe,gloss,s,fray);this.u.push(k,j/n)}
  for(let j=0;j<n;j++)for(let k=0;k<2;k++){const a=start+j*3+k;this.i.push(a,a+3,a+1,a+1,a+3,a+4)}
 }
 bake(parent,morph){
  const make=p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(this.i);g.computeVertexNormals();return g}
  const g=make(this.p);for(const [n,a,s] of [['color',this.c,3],['tip',this.t,3],['fx',this.f,4],['uv',this.u,2]])g.setAttribute(n,new T.Float32BufferAttribute(a,s))
  if(morph){const m=make(this.q);g.morphAttributes={position:[m.attributes.position],normal:[m.attributes.normal]}}
  return mesh(parent,g,feather)
 }
}
const PAL=[{ // pale bird: straw hackle and saddle, black breast and tail, blue-black wing
 hackle:[[0xd9b56a,0xf3deA4],[0xcaa352,0xf0d690],[0xe2c684,0xf8eabf]],stripe:.62,mantle:[[0x3a2c18,0xd2a950],[0x15141a,0xe0bd6c],[0x101118,0x1c1d28]],saddle:[[0xb98a3a,0xecd08a],[0xc99b48,0xf2dc9e],[0x4a3a1c,0xddb863]],
 breast:[[0x0b0b0f,0x17171d],[0x0d0c10,0x1d1b1f]],cover:[[0x14151c,0x232634],[0x3b2d16,0xcfa650],[0x0e1017,0x1a2436]],flight:[[0x0c0d12,0x15171f],[0x10121a,0x1a1e2b]],tail:[[0x07090b,0x0c1416],[0x090b10,0x0a171c]],thigh:[[0x0d0c0f,0x1a181b]],leg:0xd9b183,base:0x0c0b0d},
{ // red bird: mahogany and orange-red hackle, dark breast, green-black tail
 hackle:[[0x6e1c0d,0xb5481a],[0x7d2410,0xc85c1f],[0x541209,0x963012]],stripe:.42,mantle:[[0x3c0d0a,0x7a1c14],[0x4d100b,0x8f2416],[0x1c0b0a,0x4a1210]],saddle:[[0x64170c,0xa83c18],[0x4a110b,0x8c2a14]],
 breast:[[0x100a0a,0x231010],[0x160b0a,0x34120f]],cover:[[0x3d0d0a,0x741b13],[0x2a0c0b,0x58130f],[0x14121a,0x20222f]],flight:[[0x120d0f,0x1d1719],[0x1d0f0e,0x351511]],tail:[[0x06080a,0x0a1614],[0x08090e,0x0b1a1c]],thigh:[[0x120b0b,0x28100f]],leg:0xdcb98c,base:0x120909}]

// Lean, upright-chested trunk. s runs from vent to neck root.
const prof=[[0,-.205,.040,.018,.018],[.14,-.155,.034,.050,.046],[.34,-.085,.018,.078,.066],[.56,-.01,.004,.094,.080],[.74,.06,.0,.095,.082],[.88,.115,.014,.076,.068],[1,.158,.040,.044,.042]]
const lob=(s,i)=>{s=clamp(s);let j=0;while(j<prof.length-2&&s>prof[j+1][0])j++;const a=prof[j],b=prof[j+1],u=(s-a[0])/(b[0]-a[0]),pa=prof[j-1]||a,pb=prof[j+2]||b,h=b[0]-a[0]
 const m0=(b[i]-pa[i])/(b[0]-pa[0]||1)*h,m1=(pb[i]-a[i])/(pb[0]-a[0]||1)*h,u2=u*u,u3=u2*u;return a[i]*(2*u3-3*u2+1)+m0*(u3-2*u2+u)+b[i]*(3*u2-2*u3)+m1*(u3-u2)}
const trunk=(s,a,lift=0)=>V(lob(s,1),lob(s,2)+(lob(s,3)+lift)*cos(a),(lob(s,4)+lift)*sin(a))
const loft=(fn,m,n)=>{const p=[],ix=[];for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const v=fn(i/m,j/n*2*PI);p.push(v.x,v.y,v.z);if(i&&j){const a=i*(n+1)+j,b=a-n-1;ix.push(b-1,a-1,b,b,a-1,a)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));return g}

function buildBody(body,P){
 mesh(body,paint(loft((s,a)=>trunk(s,a,-.006),28,28),P.base),dark)
 const F=new Plumes()
 for(let r=0;r<19;r++){
  const s0=.12+r*.0475,N=30+r%2
  for(let k=0;k<N;k++){
   const a=2*PI*(k+(r%2)*.5)/N+jit(.07),top=cos(a),L=mix(.17,.24,rnd())*(top>.2?1.12:.95),s=s0+jit(.018)
   const set=top>.18?(s<.42?P.saddle:P.mantle):top>-.15?(s<.4?P.saddle:P.mantle):P.breast,[c0,c1]=pick(set)
   const lift=.004+.004*rnd(),dy=-.006*rnd()
   F.add(t=>{const q=trunk(s-L*t,a,lift+.0055*sin(t*2.6));q.y+=dy*t*t;return q},V(0,-sin(a),cos(a)),mix(.0125,.0165,rnd()),c0,c1,{stripe:set===P.saddle?.35:set===P.mantle?.25:0,gloss:set===P.breast?.35:.12,n:5,round:.5,fray:.55})
  }
 }
 // Long saddle hackles fall over the flanks and the root of the tail.
 for(const sd of [-1,1])for(let k=0;k<92;k++){
  const q=rnd(),a=sd*(.12+1.25*q),s=.12+.26*rnd(),L=.10+.075*rnd(),[c0,c1]=pick(P.saddle),o=trunk(s,a,.008),out=V(0,cos(a),sin(a))
  F.add(t=>o.clone().add(V(-L*t*(.94-.2*q),-.012*t-(.030+.085*q)*t*t,sd*(.006*t+.018*t*q))).addScaledVector(out,.012*sin(t*2.2)),V(0,-sin(a),cos(a)),.0062,c0,c1,{stripe:.3,gloss:.1,n:7,round:.75,fray:.9})
 }
 F.bake(body)
}
function buildTail(tail,P){
 const F=new Plumes()
 for(const sd of [-1,1]){
  for(let k=0;k<8;k++){const q=k/7,L=.19+.03*sin(q*PI),up=.55-.62*q,[c0,c1]=pick(P.tail)
   F.add(t=>V(-L*t*cos(up),L*t*sin(up)-.02*t*t,sd*(.006+.020*q+.045*q*t)),V(0,.35,sd),.019,c0,c1,{gloss:.55,n:7,round:.4,fray:.5})}
  // Sickles arch, then trail low, as they do in the footage.
  for(let k=0;k<15;k++){const q=k/14,L=mix(.40,.22,q)*(.93+.14*rnd()),rise=mix(.80,.12,q)+jit(.05),bend=mix(1.75,1.35,q)+jit(.12),[c0,c1]=pick(P.tail),z=sd*(.004+.034*q),w=mix(.0165,.0125,q)
   const pts=[V(0,0,0)];let ang=rise;for(let i=0;i<24;i++){pts.push(pts[i].clone().add(V(-cos(ang)*L/24,sin(ang)*L/24,0)));ang-=bend/24*(1.25-.5*i/24)}
   const cv=t=>{const x=clamp(t)*24,i=min(23,x|0);return pts[i].clone().lerp(pts[i+1],x-i).add(V(0,0,z+sd*(.03*q+.022)*t+.010*sin(t*4+k)*t))}
   F.add(cv,t=>V(0,.55,sd*.9),w,c0,c1,{gloss:1,n:15,round:.42,fray:.62,cup:.35})}
  for(let k=0;k<34;k++){const q=rnd(),L=.10+.075*rnd(),up=.7-.9*q,[c0,c1]=pick(k%4?P.tail:P.saddle)
   F.add(t=>V(.03-L*t*cos(up),.012-.03*q+L*t*sin(up)-.055*t*t,sd*(.006+.03*q+.02*t)),V(0,.6,sd),.010,c0,c1,{gloss:k%4?.8:.1,n:7,fray:.7})}
 }
 F.bake(tail)
}
// Neck: overlapping rings on short segments that follow a curve from chest to skull.
const SEG=7
function buildNeck(parent,P){
 const segs=[]
 for(let i=0;i<SEG;i++){
  const g=group(parent),u=i/(SEG-1),R=mix(.044,.0215,pow(u,.8)),F=new Plumes()
  const b=new T.SphereGeometry(1,16,12);b.scale(.040,R*.92,R*.92);mesh(g,paint(b,P.hackle[2][0]),dark)
  const N=u>.8?40:46
  for(let ring=0;ring<2;ring++)for(let k=0;k<N;k++){
   const a=2*PI*(k+ring*.5)/N+jit(.09),up=cos(a),low=u<.45&&up<-.35,[c0,c1]=low?pick(P.breast):pick(P.hackle)
   const L=mix(.135,.062,u)*(.82+.36*rnd())*(up<-.3?.8:1),x0=.022-ring*.013+jit(.005),w=mix(.0062,.0043,u)
   const make=(open,drop)=>t=>{const r=R*(.94+.05*ring)+.003+open*pow(t,.85)*L-.010*t*t*open;return V(x0-L*t*(1-.28*open),cos(a)*r-drop*t*t*L*.35,sin(a)*r)}
   F.add(make(.10,.5),V(0,-sin(a),cos(a)),w,c0,c1,{stripe:P.stripe*(low?0:mix(1,.35,u)),gloss:low?.35:.08,n:6,round:.8,fray:.95,b:make(.50+.18*rnd(),.15)})
  }
  segs.push({g,m:F.bake(g,true)})
 }
 return segs
}
function buildHead(head,P,pale){
 const parts=[],red=pale?0xd3190f:0xc41712
 const skull=new T.SphereGeometry(1,48,36),q=skull.attributes.position
 for(let i=0;i<q.count;i++){let x=q.getX(i),y=q.getY(i),z=q.getZ(i);const f=max(0,x);q.setXYZ(i,x*(.034+.006*f),y*(.0265-.008*f*f)-.004*f+.002,z*(.0215-.0075*f*f))}
 skull.computeVertexNormals();parts.push(paint(skull,red,.1))
 const blob=(c,x,y,z,a,b,d,rx=0,rz=0)=>{const g=new T.SphereGeometry(1,18,14);g.scale(a,b,d);g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);parts.push(paint(g,c,.12))}
 // Low three-ridged pea comb.
 for(const z of [-1,0,1])for(let k=0;k<9;k++){const t=k/8;blob(0xc8140f,.034-.050*t,.022+.0125*sin(PI*(.16+.78*t))+(z?-.003:.003),z*.0072,.0052,.0062+.0025*sin(t*9+z),.0042)}
 for(const s of [-1,1]){
  blob(0xb5130f,.018,-.020,s*.0085,.010,.0115,.0042,s*.2,.3);blob(0xb81712,-.013,-.0085,s*.0195,.0065,.0085,.0035);blob(0xc91a12,.013,.0125,s*.0165,.0115,.0036,.0042,0,-.18);blob(0xba140f,.011,-.0055,s*.0185,.0125,.0048,.0035)
 }
 mesh(head,mergeGeometries(parts),skinMat)
 for(const s of [-1,1]){
  const e=group(head,.0125,.0045,s*.0178);e.rotation.y=-s*.16
  const ball=(r,z,m,f=.55)=>{const g=new T.SphereGeometry(r,24,18);g.scale(1,1,f);const o=mesh(e,g,m);o.position.z=s*z;return o}
  ball(.0072,0,horn(0x2a0d08,{roughness:.7}));ball(.0058,.0014,new T.MeshPhysicalMaterial({color:pale?0xe8892a:0xd9721c,roughness:.25,clearcoat:1,clearcoatRoughness:.05}));ball(.0029,.0032,new T.MeshPhysicalMaterial({color:0x050404,roughness:.12,clearcoat:1,clearcoatRoughness:.03}),.62)
 }
 const beak=(len,h,w,hook,y)=>loft((s,a)=>{const r=pow(1-s*.985,.72);return V(.030+len*s,y-hook*pow(s,2.4)+h*r*(cos(a)>0?1:.35)*cos(a),w*r*sin(a))},18,18)
 const bm=horn(pale?0xe3bd7c:0xb98d56,{roughness:.36,clearcoat:.5})
 mesh(head,beak(.034,.0118,.0088,.0115,.0005),bm)
 const jaw=group(head,.022,-.007,0);const j=beak(.025,-.0065,.0066,.0045,.0015);j.translate(-.022,.001,0);j.computeVertexNormals();mesh(jaw,j,new T.MeshPhysicalMaterial({color:pale?0xc79a5c:0x9b7445,roughness:.4,side:T.DoubleSide}))
 return{jaw}
}
// Wing: folded pose, with the fully opened pose stored as a morph.
function buildWing(parent,P,s){
 const F=new Plumes(),fold=(x,y,o=0)=>{ // point on the flank
  const u=clamp((x+.205)/.363),h=lob(u,3)+.010+o,w=lob(u,4)+.012+o,c=clamp((y-lob(u,2))/h,-1,1);return V(x,y,s*w*sqrt(max(0,1-c*c*.92)))}
 const sh=V(.078,.036,0),rel=v=>v.sub(V(sh.x,sh.y,s*.060)),side=s*1
 const arm=q=>q<.5?V(.02*q,0,s*(.13*q/.5)):V(.01-.035*(q-.5)/.5,0,s*(.13+.085*(q-.5)/.5))
 const N=21
 for(let k=0;k<N;k++){ // flight feathers; k=0 at the body, last at the wing tip
  const q=k/(N-1),prim=q>.52,L=prim?mix(.185,.245,sin((q-.52)/.48*PI*.75)):mix(.15,.18,q/.52),[c0,c1]=pick(P.flight)
  const an=prim?mix(.10,1.32,pow((q-.52)/.48,.9)):mix(-.10,.10,q/.52),o=arm(q)
  const open=t=>o.clone().add(V(-L*t*cos(an),-.010*t-.018*t*t,s*L*t*sin(an)))
  const y0=mix(.044,-.020,q),x0=mix(-.005,.045,q),fl=min(L,.17),fd=t=>rel(fold(x0-fl*t*.98,y0-.018*t-.02*t*t*(1-q),-.001-.0002*k))
  F.add(fd,V(0,1,-s*.25),.0165,c0,c1,{gloss:.45,n:8,round:.28,fray:.28,cup:.12,b:open,sideB:V(s*sin(an)*side,0,cos(an)).setY(.02)})
 }
 for(let r=0;r<5;r++){const M=24-r*2;for(let k=0;k<M;k++)for(const face of r<4?[1,-1]:[1]){
  const q=(k+.5*(r%2))/M,L=mix(.098,.034,r/4)*(.92+.16*rnd()),[c0,c1]=pick(r>2?P.mantle:P.cover),an=mix(-.08,1.12,pow(max(0,q-.35)/.65,1.2)),o=arm(q).add(V(.006*r-.004,face*(.0045+.0022*r),0))
  const open=t=>o.clone().add(V(-L*t*cos(an),face*.004*sin(t*3)-.006*t,s*L*t*sin(an)))
  const x0=mix(-.02,.074,q)+.004*r,y0=mix(.040,-.034,abs(q*1.1-.1))+.006*r,fd=t=>rel(fold(x0-L*t*.95,y0-.012*t,.0025+.0024*r+.004*sin(t*2.5)))
  F.add(fd,V(0,1,-s*.25),mix(.0145,.0105,r/4),c0,c1,{gloss:.4,n:5,round:.42,fray:.4,b:open,sideB:V(s*sin(an),0,cos(an))})
 }}
 const g=group(parent,sh.x,sh.y,s*.060);return{g,s,m:F.bake(g,true)}
}
const TIB=.158,TAR=.128
function buildLeg(root,P,s){
 const tib=group(root),tar=group(root),foot=group(root),F=new Plumes()
 const cone=t=>mix(.047,.0125,pow(t,.72))
 mesh(tib,paint(loft((u,a)=>V(cone(u)*1.18*cos(a),TIB*u,cone(u)*.82*sin(a)),14,18),P.base),dark)
 for(let r=0;r<11;r++)for(let k=0;k<22;k++){const a=2*PI*(k+.5*(r%2))/22+jit(.1),u=r/11.5,L=.045+.015*rnd(),[c0,c1]=pick(P.thigh)
  F.add(t=>{const y=u*TIB+L*t,c=cone(clamp(y/TIB))+.003+.002*sin(t*3);return V(c*1.18*cos(a),y,c*.82*sin(a))},V(-sin(a),0,cos(a)),.0095,c0,c1,{gloss:.25,n:4,fray:.6})}
 F.bake(tib)
 const scale=[],leg=P.leg
 const ball=(x,y,z,a,b,c)=>{const g=new T.SphereGeometry(1,16,12);g.scale(a,b,c);g.translate(x,y,z);scale.push(paint(g,leg,.08))}
 ball(0,0,0,.0135,.0145,.0115);scale.push(paint(loft((u,a)=>V((.0088+.0025*pow(abs(u*2-1),3))*cos(a)*1.12,TAR*u,(.0078+.002*pow(abs(u*2-1),3))*sin(a)),24,16),leg,.06))
 for(let k=0;k<19;k++){const t=(k+.6)/20,g=new T.SphereGeometry(1,12,8);g.scale(.0052,.0046,.0082);g.translate(.0066,TAR*t,0);scale.push(paint(g,leg,.12))} // front scutes
 const spur=new T.ConeGeometry(.0042,.016,10);spur.rotateZ(PI/2);spur.translate(-.015,TAR*.70,-s*.003);scale.push(paint(spur,0xb99567,.08)) // natural spur
 const lm=horn(0xffffff,{vertexColors:true,roughness:.55,clearcoat:.12});mesh(tar,mergeGeometries(scale),lm)
 // Toes, flat, with a curled morph for flight.
 const toe=curl=>{const gs=[];for(const [an,L] of [[-.52,.060],[0,.076],[.50,.058],[PI-.25*s,.030]]){
  const pts=[];let x=0,y=.004,b=0;for(let i=0;i<=8;i++){pts.push(V(x*cos(an),y,x*sin(an)));b-=curl*(.25+.05*i);x+=L/8*cos(b);y+=L/8*sin(b)}
  const c=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(c,18,.0062,10,false),p=g.attributes.position
  for(let i=0;i<=18;i++){const o=c.getPointAt(i/18),k=(1-.38*i/18)*(1+.13*sin(i*2.1));for(let j=0;j<=10;j++){const n=i*11+j;p.setXYZ(n,o.x+(p.getX(n)-o.x)*k,o.y+(p.getY(n)-o.y)*k,o.z+(p.getZ(n)-o.z)*k)}}
  gs.push(paint(g,leg,.08));const e=pts[8],d=e.clone().sub(pts[7]).normalize(),cl=new T.ConeGeometry(.0037,.017,9);cl.translate(0,.007,0);cl.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.add(V(0,-.22,0)).normalize()));cl.translate(e.x,e.y,e.z);gs.push(paint(cl,0x9c8058,.06))}
  const g=mergeGeometries(gs);g.computeVertexNormals();return g}
 seed=4000+s;const A=toe(0);seed=4000+s;const B=toe(.55);A.morphAttributes={position:[B.attributes.position],normal:[B.attributes.normal]}
 return{s,tib,tar,foot,m:mesh(foot,A,lm)}
}
const X=V(1,0,0),Y=V(0,1,0),basis=(q,x,y)=>{const a=x.clone().normalize(),c=a.clone().cross(y).normalize(),b=c.clone().cross(a);return q.setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,c))}
export function bird(scene,i){
 seed=9137+i*311;const P=PAL[i],root=group(scene),body=group(root),neck=group(root),head=group(root),tail=group(body,-.172,.050,0)
 buildBody(body,P);buildTail(tail,P);const segs=buildNeck(neck,P),{jaw}=buildHead(head,P,i===0)
 const wings=[1,-1].map(s=>buildWing(body,P,s)),legs=[1,-1].map(s=>buildLeg(root,P,s))
 const info={reach:0,root}
 info.pose=(s,foe)=>{
  const t=s.t,air=min(...s.feet.map(f=>f.air))
  body.position.copy(s.p);body.quaternion.copy(s.q)
  const breath=1+.006*sin(t*9+i*2);body.scale.set(1,breath,breath)
  tail.rotation.z=(i?.10:-.02)-s.pitch*.18+s.tail+.02*sin(t*5+i);tail.scale.set(1,1+.12*s.spread,1+.8*s.spread)
  // Neck: cubic from the chest to the skull, tangent to both.
  const look=foe.clone().sub(s.head).normalize(),fwd=V(1,0,0).applyQuaternion(s.q),up=V(0,1,0).applyQuaternion(s.q)
  const flat=V(cos(s.yaw),0,-sin(s.yaw));look.lerp(flat,.22).normalize();look.y=clamp(look.y,-.5,.35);look.normalize()
  const A=V(.128,.040,0).applyQuaternion(s.q).add(s.p),D=s.head.clone().addScaledVector(look,-.022).add(V(0,-.006,0)),L=A.distanceTo(D)
  const B=A.clone().addScaledVector(fwd,L*.40).addScaledVector(up,L*.12),C=D.clone().addScaledVector(look,-L*.34).add(V(0,-L*.10,0)),cv=new T.CubicBezierCurve3(A,B,C,D)
  segs.forEach(({g,m},k)=>{const u=k/(SEG-1)*.95;g.position.copy(cv.getPoint(u));basis(g.quaternion,cv.getTangent(u),up.clone().lerp(Y,u));g.scale.set(clamp(L/.20,.72,1.35),1,1);m.morphTargetInfluences[0]=s.flare*(.94+.06*sin(t*23+k))})
  head.position.copy(s.head);basis(head.quaternion,look,Y);head.rotateX(.05*sin(t*3.1+i*2));jaw.rotation.z=-.03-.16*s.spread
  // Wings beat at the measured elevations; both sides share one reading.
  for(const w of wings){const o=s.spread,e=s.elev*o;w.m.morphTargetInfluences[0]=o;w.g.rotation.set(-w.s*e,0,-.16*o*sin(e),'XYZ');w.g.position.z=w.s*(.060+.006*o)}
  legs.forEach((l,j)=>{
   const f=s.feet[j],hip=V(-.012,-.030,l.s*.046).applyQuaternion(s.q).add(s.p),ank=f.p.clone().add(V(0,.002,0)),d=ank.clone().sub(hip),n=d.length(),R=TIB+TAR
   info.reach=max(info.reach,n-R);const r=clamp(n,.075,R*.996),ax=d.multiplyScalar(1/n)
   const k=(TIB*TIB-TAR*TAR+r*r)/(2*r),h=sqrt(max(0,TIB*TIB-k*k)),back=flat.clone().negate().lerp(fwd.clone().negate(),.3)
   back.addScaledVector(ax,-back.dot(ax)).normalize()
   const st=n/r,hock=hip.clone().addScaledVector(ax,k*(n>r?st:1)).addScaledVector(back,h),end=n<.075?hip.clone().addScaledVector(ax,.075):ank
   const z=ax.clone().cross(back)
   l.tib.position.copy(hip);const ty=hock.clone().sub(hip);l.tib.scale.set(1,ty.length()/TIB,1);l.tib.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(ty.clone().normalize().cross(z).normalize(),ty.clone().normalize(),z.clone().normalize()))
   l.tar.position.copy(end);const u=hock.clone().sub(end);l.tar.scale.set(1,u.length()/TAR,1);u.normalize();const fx=u.clone().cross(z).normalize();if(fx.dot(flat)<0)fx.negate();l.tar.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(fx,u,fx.clone().cross(u)))
   l.foot.position.copy(end).add(V(0,-.002*(1-f.air)-.006*(1-f.air),0))
   const ff=flat.clone().applyAxisAngle(Y,-l.s*.12),qa=basis(new T.Quaternion(),ff,Y),qb=basis(new T.Quaternion(),fx.clone().addScaledVector(u,-.35),u)
   l.foot.quaternion.copy(qa).slerp(qb,f.air);l.m.morphTargetInfluences[0]=f.air*.75
  })
 }
 return info
}
