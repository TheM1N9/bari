import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {V,clamp} from './solve.js'
import {lit} from './light.js'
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
  diffuseColor.rgb*=vColor;float ax=abs(vF.x),ly=vF.y,sd=vFx.z*91.;
  float fine=smoothstep(.65,.9,vFx.w);float aa=1.-smoothstep(.35,1.1,fwidth(ly*170.));float barb=mix(mix(.5,vn(vec2((ly-ax*.10)*170.+sd,vF.x*2.5+sd)),aa),.25+.5*vn(vec2(ly*9.+sd,vF.x*7.+sd*2.)),fine);
  float clump=vn(vec2((ly-ax*.13)*30.+sd*3.,floor(vF.x*.5+.5)*7.+sd));
  float edge=mix(1.,.42+.62*clump,vFx.w*smoothstep(.12,.9,ly));
  if(ax>edge)discard;
  vec3 fc=mix(diffuseColor.rgb,vTip,smoothstep(.12,.86,ly+(barb-.5)*.16));
  float stripe=vFx.x*(1.-smoothstep(.10,.44,ax+.16*(barb-.5)))*(1.-smoothstep(.55,.95,ly)*.75);
  fc=mix(fc,vec3(.012,.010,.012),stripe);
  fc*=.72+.55*barb;fc*=mix(.34,1.08,smoothstep(.0,.55,ly));
  fc+=(fc*.55+vec3(.004,.0035,.003))*(1.-smoothstep(.015,.07,ax))*(1.-ly);
  fc*=1.-.32*smoothstep(.55,1.,ax/edge);fc+=(vec3(.030,.030,.036)+fc*.25)*smoothstep(.5,.97,ly)*(.4+barb)+vec3(.006,.006,.008);
  diffuseColor.rgb=fc;`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  vec3 fdx=dFdx(-vViewPosition),fdy=dFdy(-vViewPosition);vec2 dh=vec2(dFdx(barb),dFdy(barb))*.00045*aa;
  vec3 r1=cross(fdy,normal),r2=cross(normal,fdx);float det=dot(fdx,r1);
  normal=normalize(abs(det)*normal-sign(det)*(dh.x*r1+dh.y*r2)*(faceDirection));
  normal=normalize(normal+.20*(vec3(h21(vec2(sd,1.)),h21(vec2(sd,2.)),h21(vec2(sd,3.)))-.5));`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.66,.36,vFx.y)+.12*(barb-.5);')
 .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
  float nv=abs(dot(normal,normalize(vViewPosition)));
  vec3 iris=mix(vec3(.10,.11,.30),vec3(.03,.30,.27),smoothstep(.25,.95,nv+.5*(vn(vec2(sd,ly*3.))-.5)));iris*=.45+.9*barb;
  material.specularColor=mix(vec3(.022),iris*.42+.026,vFx.y)*(.35+.65*smoothstep(.05,.7,ly));material.specularF90=mix(.18,.34,vFx.y);
  material.diffuseColor+=iris*vFx.y*.022*smoothstep(.1,.8,ly);`)
}
lit(feather,{lite:true,sss:[.014,.70,['1.08','.90','.62']]})
const horn=(c,o={})=>lit(new T.MeshPhysicalMaterial({color:c,roughness:.46,clearcoat:.25,clearcoatRoughness:.5,...o}),{lite:true,sss:[.007,.45,['1.1','.72','.38']]})
const skinMat=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.62,clearcoat:.16,clearcoatRoughness:.5})
skinMat.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;')
 s.fragmentShader=NOISE+'\nvarying vec3 vO;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float pap=vn(vO.xy*620.)*.6+vn(vO.zy*540.+7.)*.4;float big=vn(vO.xy*150.+vO.z*90.);diffuseColor.rgb*=(.55+.60*pap)*(.72+.5*big);')
 .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n vec3 gp=vec3(dFdx(pap),dFdy(pap),0.);normal=normalize(normal-gp*.8);')
}
// Blood close under thin skin: comb and wattles glow when the sun is behind them.
lit(skinMat,{lite:true,sss:[.010,.95,['1.30','.40','.24']]})
const dark=lit(new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),{lite:true})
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
 hackle:[[0x9c7c44,0xe3c88c],[0x7d6236,0xd3b374],[0xb0925a,0xeedcae]],stripe:.92,mantle:[[0x4a3a20,0xd9bb78],[0x2a241c,0xe2c88c],[0x101118,0x20222e],[0x5a4828,0xdcc080]],saddle:[[0x9c7a3c,0xdcbc78],[0xa98848,0xe8d096],[0x3a2d1a,0xc8a45c]],
 breast:[[0x0e0e12,0x22222a],[0x111015,0x2b292d],[0x1a1512,0x3b3126]],cover:[[0x12131a,0x272b3a],[0x3b3020,0xcaab68],[0x0e1017,0x1e2a40],[0x14161e,0x2a3144]],flight:[[0x0c0d12,0x15171f],[0x10121a,0x1a1e2b]],tail:[[0x07090b,0x0c1416],[0x090b10,0x0a171c]],thigh:[[0x100f12,0x29272b],[0x15120f,0x382f25]],leg:0xcf9c52,base:0x0c0b0d},
{ // red bird: mahogany and orange-red hackle, dark breast, green-black tail
 hackle:[[0x54140b,0x8f3016],[0x611a0d,0xa63f1a],[0x3f0e08,0x74210f]],stripe:.42,mantle:[[0x3c0d0a,0x7a1c14],[0x4d100b,0x8f2416],[0x1c0b0a,0x4a1210]],saddle:[[0x4d110a,0x862a14],[0x380d09,0x6d1e11]],
 breast:[[0x130b0b,0x2e1412],[0x1b0c0a,0x4a1812]],cover:[[0x3d0d0a,0x741b13],[0x2a0c0b,0x58130f],[0x14121a,0x20222f]],flight:[[0x120d0f,0x1d1719],[0x1d0f0e,0x351511]],tail:[[0x06080a,0x0a1614],[0x08090e,0x0b1a1c]],thigh:[[0x160c0b,0x351411],[0x1b0d0b,0x46180f]],leg:0xd2a45e,base:0x120909}]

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
 const feathers=F.bake(body)
 // A low roll can press breast feathers into the soil too. Use the unbent
 // rest mesh every time so backward scrubbing gives the same result.
 const pos=feathers.geometry.attributes.position,rest=pos.array.slice()
 const up=V(),v=V()
 return ()=>{
  const m=body.matrix,e=m.elements
  up.set(e[1],e[5],e[9]);up.divideScalar(up.lengthSq())
  for(let j=0;j<rest.length;j+=3){
   v.fromArray(rest,j)
   const y=e[1]*v.x+e[5]*v.y+e[9]*v.z+e[13]
   if(y<.022)v.addScaledVector(up,.002+.020*Math.exp((y-.022)/.020)-y)
   v.toArray(pos.array,j)
  }
  pos.needsUpdate=true
 }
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
   F.add(cv,t=>V(0,.55,sd*.9),w,c0,c1,{gloss:.8,n:15,round:.42,fray:.62,cup:.35})}
  for(let k=0;k<34;k++){const q=rnd(),L=.10+.075*rnd(),up=.7-.9*q,[c0,c1]=pick(k%4?P.tail:P.saddle)
   F.add(t=>V(.03-L*t*cos(up),.012-.03*q+L*t*sin(up)-.055*t*t,sd*(.006+.03*q+.02*t)),V(0,.6,sd),.010,c0,c1,{gloss:k%4?.8:.1,n:7,fray:.7})}
 }
 F.bake(tail)
}
// Neck. Every hackle is laid along the neck's own curve, then over the shoulders, a little above the skin.
// Curve the feathers with the neck to reduce clipping at the bend and shoulders.
const sm01=x=>{x=clamp(x);return x*x*(3-2*x)}
const SEG=7,CUT=56,NR=u=>mix(.050,.0225,pow(clamp(u),.75))
const xs=x=>{x=clamp(x,prof[0][1],prof[6][1]);let j=0;while(j<5&&x>prof[j+1][1])j++;const a=prof[j],b=prof[j+1];let lo=a[0],hi=b[0];for(let k=0;k<12;k++){const m=(lo+hi)/2;lob(m,1)<x?lo=m:hi=m}return(lo+hi)/2}
const TRX=48,TR=Array.from({length:TRX+1},(_,i)=>{const x=-.205+.363*i/TRX,s=xs(x);return[lob(s,2),lob(s,3),lob(s,4)]})
// Trunk outline at x: centre height, half height, half width.
const slice=(x,o)=>{const f=clamp((x+.205)/.363)*TRX,i=min(TRX-1,f|0),u=f-i,a=TR[i],b=TR[i+1];o[0]=a[0]+(b[0]-a[0])*u;o[1]=a[1]+(b[1]-a[1])*u;o[2]=a[2]+(b[2]-a[2])*u;return o}
function buildNeck(parent,P){
 const F=new Plumes(),A=[],ROWS=17
 for(let r=0;r<ROWS;r++){const u0=r/(ROWS-1),N=Math.round(mix(52,34,u0));for(let k=0;k<N;k++){
  const u=clamp(u0+jit(.022)),a=2*PI*(k+(r%2)*.5)/N+jit(.08),up=cos(a),low=u<.42&&up<-.35,[c0,c1]=low?pick(P.breast):pick(P.hackle),L=mix(.128,.060,u)*(.82+.36*rnd())*(up<-.3?.8:1),w=mix(.0066,.0044,u),n=6
  F.add(t=>V(-L*t,.05,0),V(0,0,1),w,c0,c1,{stripe:P.stripe*(low?0:mix(1,.35,u)),gloss:low?.35:.08,n,round:.8,fray:.95})
  const lift=.0022+.0045*rnd(),open=(.46+.20*rnd())*(up<0?mix(1,mix(.16,.75,u),min(1,-up*1.6)):1);for(let j=0;j<=n;j++){const t=j/n,wd=w*max(.03,pow(sin(PI*min(1,.10+.90*pow(t,.86))),.8));for(let q=-1;q<=1;q++)A.push(u,cos(a),sin(a),L*t,lift+.0045*sin(t*2.6),open*L*pow(t,.92),wd*q,q?-wd*.22:0,t)}
 }}
 const m=F.bake(parent),g=m.geometry,D=new Float32Array(A),pos=g.attributes.position,nor=g.attributes.normal;pos.setUsage(T.DynamicDrawUsage);nor.setUsage(T.DynamicDrawUsage)
 const CN=16,CM=22,core=loft((u,a)=>V(u,cos(a),sin(a)),CM,CN),cm=mesh(parent,paint(core,P.hackle[2][0]),dark),cp=core.attributes.position
 const HX=V(),JD=new Float32Array(SEG),joints=Array.from({length:SEG},()=>group(parent)),n=CUT+1,C=new Float32Array(n*15),pt=Array.from({length:n},V),tn=Array.from({length:n},V),nn=Array.from({length:n},V),bb=V(),x1=V(),o3=[0,0,0],inv=new T.Matrix4();let sign=0
 const pose=(cv,body,headUp,flare,skull)=>{HX.copy(skull)
  // Even steps along the curve, with a frame carried along it and untwisted into the head.
  let len=0;const raw=cv.getPoints(90),acc=[0];for(let i=1;i<=90;i++)acc.push(len+=raw[i].distanceTo(raw[i-1]));let j=0;for(let i=0;i<n;i++){const d=len*i/CUT;while(j<89&&acc[j+1]<d)j++;pt[i].copy(raw[j]).lerp(raw[j+1],clamp((d-acc[j])/(acc[j+1]-acc[j]||1)))}
  for(let i=0;i<n;i++)tn[i].copy(pt[min(CUT,i+1)]).sub(pt[max(0,i-1)]).normalize()
  nn[0].setFromMatrixColumn(body,1).normalize();nn[0].addScaledVector(tn[0],-nn[0].dot(tn[0])).normalize();for(let i=1;i<n;i++)nn[i].copy(nn[i-1]).addScaledVector(tn[i],-nn[i-1].dot(tn[i])).normalize()
  x1.copy(headUp).addScaledVector(tn[CUT],-headUp.dot(tn[CUT])).normalize();const twist=Math.atan2(bb.crossVectors(tn[CUT],nn[CUT]).dot(x1),nn[CUT].dot(x1)),ds=len/CUT
  for(let i=0;i<n;i++){const u=i/CUT,th=twist*u*u*(3-2*u),c=cos(th),s=sin(th);bb.crossVectors(tn[i],nn[i]);const Nx=nn[i].x*c+bb.x*s,Ny=nn[i].y*c+bb.y*s,Nz=nn[i].z*c+bb.z*s,p=max(0,i-2),q=min(CUT,i+2),k=1/((q-p)*ds),o=i*15,T0=tn[i]
   C[o]=pt[i].x;C[o+1]=pt[i].y;C[o+2]=pt[i].z;C[o+3]=T0.x;C[o+4]=T0.y;C[o+5]=T0.z;C[o+6]=Nx;C[o+7]=Ny;C[o+8]=Nz;C[o+9]=T0.y*Nz-T0.z*Ny;C[o+10]=T0.z*Nx-T0.x*Nz;C[o+11]=T0.x*Ny-T0.y*Nx;C[o+12]=(tn[q].x-tn[p].x)*k;C[o+13]=(tn[q].y-tn[p].y)*k;C[o+14]=(tn[q].z-tn[p].z)*k}
  let fold=0;for(let i=0;i<n;i++)fold=max(fold,C[i*15+12]**2+C[i*15+13]**2+C[i*15+14]**2);fold=fold>36
  joints.forEach((g,k)=>{const i=Math.round(k/(SEG-1)*.95*CUT);JD[k]=i*ds;g.position.copy(pt[i])})
  const e=body.elements,E=inv.copy(body).invert().elements,st=pow(clamp(len/.20,.70,1.4),.6),X=new Float32Array(15),out=[0,0,0,0,0,0]
  // A point h above the skin at distance d along the neck. Behind the neck base it follows the trunk.
  const at=(d,ca,sa,h,wx,r0)=>{const f=clamp(d/ds,0,CUT-.001),i=f|0,u=f-i,o=i*15;for(let k=0;k<15;k++)X[k]=C[o+k]+(C[o+15+k]-C[o+k])*u
   const dx=X[6]*ca+X[9]*sa,dy=X[7]*ca+X[10]*sa,dz=X[8]*ca+X[11]*sa,bend=X[12]*dx+X[13]*dy+X[14]*dz;let R=r0;if(bend>0)h=min(h,max(.002,.80/bend-R)) // inside of a bend: stay short of the fold
   const tx=-X[6]*sa+X[9]*ca,ty=-X[7]*sa+X[10]*ca,tz=-X[8]*sa+X[11]*ca,rr=R+h;let px=X[0]+dx*rr+tx*wx,py=X[1]+dy*rr+ty*wx,pz=X[2]+dz*rr+tz*wx,ox=dx,oy=dy,oz=dz,bx=X[3],by=X[4],bz=X[5]
   if(d<.055){const lx=min(.156,.128+d);slice(lx,o3);const g=h+.009+.013*clamp((.115-lx)/.05)*abs(sa),yy=o3[0]+(o3[1]+g)*ca-sa*wx,zz=(o3[2]+g)*sa+ca*wx,w=clamp(d/.055),k=w*w*(3-2*w);const wxx=e[0]*lx+e[4]*yy+e[8]*zz+e[12],wy=e[1]*lx+e[5]*yy+e[9]*zz+e[13],wz=e[2]*lx+e[6]*yy+e[10]*zz+e[14];px=wxx+(px-wxx)*k;py=wy+(py-wy)*k;pz=wz+(pz-wz)*k
    const ux=e[4]*ca+e[8]*sa,uy=e[5]*ca+e[9]*sa,uz=e[6]*ca+e[10]*sa;ox=ux+(ox-ux)*k;oy=uy+(oy-uy)*k;oz=uz+(oz-uz)*k;bx=e[0]+(bx-e[0])*k;by=e[1]+(by-e[1])*k;bz=e[2]+(bz-e[2])*k}
   // Raised or bent feathers that reach the back or breast rest on it.
   const lx=E[0]*px+E[4]*py+E[8]*pz+E[12];if(lx<.170&&lx>-.2){let ly=E[1]*px+E[5]*py+E[9]*pz+E[13],lz=E[2]*px+E[6]*py+E[10]*pz+E[14];slice(min(lx,.150),o3);const nose=lx>.140?sqrt(max(0,1-((lx-.140)/.030)**2)):1;o3[1]*=nose;o3[2]*=nose;const g=.010*nose+1e-4,a=(ly-o3[0])/(o3[1]+g),b=lz/(o3[2]+g),q=sqrt(a*a+b*b);if(q<1){if(q<.08){ly=o3[0]+ca*(o3[1]+g);lz=sa*(o3[2]+g)}else{ly=o3[0]+(ly-o3[0])/q;lz/=q}px=e[0]*lx+e[4]*ly+e[8]*lz+e[12];py=e[1]*lx+e[5]*ly+e[9]*lz+e[13];pz=e[2]*lx+e[6]*ly+e[10]*lz+e[14]}}
   // Nor may they enter another stretch of the neck when it folds.
   if(fold)for(let k=0;k<SEG;k++){if(abs(JD[k]-d)<.05)continue;const J=joints[k].position,r=NR(JD[k]/len),a=px-J.x,b=py-J.y,c=pz-J.z,q=a*a+b*b+c*c;if(q<r*r&&q>1e-9){const k=r/sqrt(q);px=J.x+a*k;py=J.y+b*k;pz=J.z+c*k}}
   {const a=px-HX.x,b=py-HX.y,c=pz-HX.z,q=a*a+b*b+c*c;if(q<.00090&&q>1e-9){const k=.0300/sqrt(q);px=HX.x+a*k;py=HX.y+b*k;pz=HX.z+c*k}}
   out[0]=px;out[1]=max(.002,py);out[2]=pz;out[3]=ox;out[4]=oy;out[5]=oz;out[6]=bx;out[7]=by;out[8]=bz;out[9]=tx;out[10]=ty;out[11]=tz}
  const pa=pos.array,na=nor.array,V9=D.length/9;if(!g.attributes.before){g.setAttribute('before',new T.BufferAttribute(pa.slice(),3).setUsage(T.DynamicDrawUsage))}else{g.attributes.before.array.set(pa);g.attributes.before.needsUpdate=true}
  for(let i=0,o=0,w=0;i<V9;i++,o+=9,w+=3){const u=D[o],Lt=D[o+3]*st,fl=flare*D[o+5]*st,d=u*len*.965+.004-Lt*(1-.22*flare),h=D[o+4]+fl*(d<0?1-.45*min(1,-d/.07):1)+D[o+7];at(d,D[o+1],D[o+2],h,D[o+6],NR(d/len))
   pa[w]=out[0];pa[w+1]=out[1];pa[w+2]=out[2];const sl=flare*.55,sd=D[o+6]?Math.sign(D[o+6])*.24:0;let a=(out[3]+out[6]*sl+out[9]*sd),b=(out[4]+out[7]*sl+out[10]*sd),c=(out[5]+out[8]*sl+out[11]*sd);const l=(sign||1)/sqrt(a*a+b*b+c*c);na[w]=a*l;na[w+1]=b*l;na[w+2]=c*l}
  if(!sign){const ix=g.index.array,p=k=>V(pa[ix[k]*3],pa[ix[k]*3+1],pa[ix[k]*3+2]),a=p(12),f=p(13).sub(a).cross(p(14).sub(a)),w=ix[12]*3;sign=f.x*na[w]+f.y*na[w+1]+f.z*na[w+2]<0?-1:1;if(sign<0)for(let i=0;i<na.length;i++)na[i]*=-1}
  pos.needsUpdate=nor.needsUpdate=true
  for(let i=0,k=0;i<=CM;i++)for(let j=0;j<=CN;j++,k++){const u=i/CM,a=j/CN*2*PI,d=u*len;at(d,cos(a),sin(a),-.006,0,NR(u));cp.setXYZ(k,out[0],out[1],out[2])}cp.needsUpdate=true;core.computeVertexNormals()
 }
 return{joints,core:cm,hackle:m,pose}
}
function buildHead(head,P,pale){
 const parts=[],red=pale?0xb01b14:0x9f1a15
 const skull=new T.SphereGeometry(1,48,36),q=skull.attributes.position
 for(let i=0;i<q.count;i++){let x=q.getX(i),y=q.getY(i),z=q.getZ(i);const f=max(0,x);q.setXYZ(i,x*(.034+.006*f),y*(.0265-.008*f*f)-.004*f+.002,z*(.0215-.0075*f*f))}
 skull.computeVertexNormals();parts.push(paint(skull,red,.1))
 const blob=(c,x,y,z,a,b,d,rx=0,rz=0)=>{const g=new T.SphereGeometry(1,18,14);g.scale(a,b,d);g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);parts.push(paint(g,c,.12))}
 // Low three-ridged pea comb.
 for(const z of [-1,0,1])for(let k=0;k<9;k++){const t=k/8;blob(0xa81a14,.034-.050*t,.022+.0125*sin(PI*(.16+.78*t))+(z?-.003:.003),z*.0072,.0052,.0062+.0025*sin(t*9+z),.0042)}
 for(const s of [-1,1]){
  blob(0x981712,.018,-.020,s*.0085,.010,.0115,.0042,s*.2,.3);blob(0x931712,-.013,-.0085,s*.0195,.0065,.0085,.0035);blob(0xa91c15,.013,.0125,s*.0165,.0115,.0036,.0042,0,-.18);blob(0x961610,.011,-.0055,s*.0185,.0125,.0048,.0035)
 }
 mesh(head,mergeGeometries(parts),skinMat)
 const lids=[];for(const s of [-1,1]){
  const e=group(head,.0125,.0045,s*.0178);e.rotation.y=-s*.16
  const ball=(r,z,m,f=.55)=>{const g=new T.SphereGeometry(r,24,18);g.scale(1,1,f);const o=mesh(e,g,m);o.position.z=s*z;return o}
  ball(.0072,0,horn(0x2a0d08,{roughness:.7}));ball(.0058,.0014,new T.MeshPhysicalMaterial({color:pale?0xe8892a:0xd9721c,roughness:.25,clearcoat:1,clearcoatRoughness:.05}));ball(.0029,.0032,new T.MeshPhysicalMaterial({color:0x050404,roughness:.12,clearcoat:1,clearcoatRoughness:.03}),.62)
  const lid=ball(.0068,.0012,horn(0x8f3a2c,{roughness:.6}),.62);lid.visible=false;lids.push(lid)
 }
 const beak=(len,h,w,hook,y)=>loft((s,a)=>{const r=pow(1-s*.985,.72);return V(.026+len*s,y-hook*pow(s,2.4)+h*r*(cos(a)>0?1:.35)*cos(a),w*r*sin(a))},18,18)
 const bm=horn(pale?0xe3bd7c:0xb98d56,{roughness:.36,clearcoat:.5})
 mesh(head,beak(.043,.0142,.0100,.0140,.0005),bm)
 const jaw=group(head,.022,-.007,0);const j=beak(.033,-.0078,.0078,.0060,.0015);j.translate(-.022,.001,0);j.computeVertexNormals();mesh(jaw,j,new T.MeshPhysicalMaterial({color:pale?0xc79a5c:0x9b7445,roughness:.4,side:T.DoubleSide}))
 return{jaw,lids}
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
const TIB=.166,TAR=.136,SWING=.156
function buildLeg(root,P,s){
 const upper=group(root),tib=group(root),tar=group(root),foot=group(root),F=new Plumes()
 // Join the pelvis to the mobile knee instead of lengthening the shank.
 const thigh=new T.SphereGeometry(1,18,12)
 thigh.scale(.052,.5,.044);thigh.translate(0,.5,0)
 const savedSeed=seed;mesh(upper,paint(thigh,P.base),dark);seed=savedSeed
 const cone=t=>mix(.050,.0125,pow(t,1.05))+.006*sin(PI*t)
 mesh(tib,paint(loft((u,a)=>V(cone(u)*1.18*cos(a),TIB*u,cone(u)*.82*sin(a)),14,18),P.base),dark)
 for(let r=0;r<11;r++)for(let k=0;k<22;k++){const a=2*PI*(k+.5*(r%2))/22+jit(.1),u=r/12.5,L=.045+.015*rnd(),e=rnd(),[c0,c1]=pick(P.thigh)
  F.add(t=>{const y=min(u*TIB+L*t,TIB*(.93+.13*e)),c=cone(clamp(y/TIB))+.003+.002*sin(t*3);return V(c*1.18*cos(a),y,c*.82*sin(a))},V(-sin(a),0,cos(a)),mix(.0115,.0058,u),c0,c1,{gloss:.2,n:4,fray:.6})}
 F.bake(tib)
 const scale=[],leg=P.leg
 const ball=(x,y,z,a,b,c)=>{const g=new T.SphereGeometry(1,16,12);g.scale(a,b,c);g.translate(x,y,z);scale.push(paint(g,leg,.08))}
 ball(0,0,0,.0135,.0145,.0115);ball(0,TAR,0,.0125,.014,.0115);scale.push(paint(loft((u,a)=>V((.0088+.0025*pow(abs(u*2-1),3))*cos(a)*1.12,TAR*u,(.0078+.002*pow(abs(u*2-1),3))*sin(a)),24,16),leg,.06))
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
 return{s,upper,tib,tar,foot,m:mesh(foot,A,lm)}
}
const X=V(1,0,0),Y=V(0,1,0),basis=(q,x,y)=>{const a=x.clone().normalize(),c=a.clone().cross(y).normalize(),b=c.clone().cross(a);return q.setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,c))}
export function bird(scene,i){
 seed=9137+i*311;const P=PAL[i],root=group(scene),body=group(root),neck=group(root),head=group(root),tail=group(body,-.172,.050,0)
 const bendFlank=buildBody(body,P);buildTail(tail,P);const hackle=buildNeck(neck,P),{jaw,lids}=buildHead(head,P,i===0)
 const wings=[1,-1].map(s=>buildWing(body,P,s)),legs=[1,-1].map(s=>buildLeg(root,P,s))
 const hull=g=>{const p=g.geometry.attributes.position,a=[];for(let i=0;i<p.count;i++)a.push(V().fromBufferAttribute(p,i));return a}
 const tailPts=hull(tail.children[0]),q=V(),m4=new T.Matrix4()
 const info={reach:0,miss:0,root}
 info.pose=(s,foe)=>{
  const t=s.t,air=min(...s.feet.map(f=>f.air))
  body.position.copy(s.p);body.quaternion.copy(s.q)
  const breath=1+.006*sin(t*9+i*2);body.scale.set(1.04,1.07*breath,1.05*breath)
  tail.position.set(-.172,.050,0)
  tail.rotation.z=(i?.02:.16)-s.pitch*.18+s.tail+.02*sin(t*5+i);tail.scale.set(1,1+.12*s.spread,1+.8*s.spread)
  // The tail is swept up and back wherever it would press into the ground.
  body.updateMatrix();bendFlank();for(let n=0;n<9;n++){tail.updateMatrix();m4.multiplyMatrices(body.matrix,tail.matrix);let y=1;for(const p of tailPts)y=min(y,q.copy(p).applyMatrix4(m4).y);if(y>.004)break;tail.rotation.z-=clamp((.006-y)*2.2,.01,.35)}
  // If the joint itself is down, rotation alone cannot keep the tail clear.
  tail.updateMatrix();m4.multiplyMatrices(body.matrix,tail.matrix)
  let floorGap=1
  for(const p of tailPts)floorGap=min(floorGap,q.copy(p).applyMatrix4(m4).y)
  if(floorGap<.004)tail.position.add(V(0,.004-floorGap,0).applyQuaternion(s.q.clone().invert()).divide(body.scale))
  // Neck: cubic from the chest to the skull, tangent to both.
  const look=foe.clone().sub(s.head).normalize(),fwd=V(1,0,0).applyQuaternion(s.q),up=V(0,1,0).applyQuaternion(s.q)
  const flat=V(cos(s.yaw),0,-sin(s.yaw));look.lerp(flat,s.lookUp>.05?.95:.22).normalize();if(s.sac&&!(s.lookUp>.05))look.applyAxisAngle(Y,s.sac[0]*(1-s.spread));look.y=clamp(look.y+(s.sac?s.sac[1]*.5:0),-.5,.35)+(s.lookUp||0)*1.25;look.normalize()
  const A=V(.128,.040,0).applyQuaternion(s.q).add(s.p),D=s.head.clone().addScaledVector(look,-.022).add(V(0,-.006,0)),L=A.distanceTo(D)
  const B=A.clone().addScaledVector(fwd,L*.40).addScaledVector(up,L*.12),C=D.clone().addScaledVector(look,-L*.34).add(V(0,-L*.10,0)),cv=new T.CubicBezierCurve3(A,B,C,D)
  head.position.copy(s.head);head.scale.setScalar(1.08);basis(head.quaternion,look,Y);head.rotateX(.05*sin(t*3.1+i*2)+(s.tilt||0));jaw.rotation.z=-.03-.08*s.spread-.46*(s.beak||0);const bl=(t*.37+i*.41+.13*sin(t*.9))%1;lids.forEach(l=>l.visible=bl<.030)
  body.updateMatrix();hackle.pose(cv,body.matrix,Y.clone().applyQuaternion(head.quaternion),clamp(s.flare*(.96+.04*sin(t*23)),0,1.05),V(.003,0,0).applyQuaternion(head.quaternion).add(head.position))
  // Wings beat at the measured elevations; both sides share one reading.
  for(const w of wings){const wk=clamp((s.ws||0)*w.s),o=min(max(s.spread,wk),(w.s>0?s.roomR:s.roomL)??1),e=max(s.elev*s.spread*(1-wk)+(s.we||0)*wk,(w.s*s.roll-Math.asin(clamp((s.p.y-.05)/.46)))*min(1,o*2.5));w.m.morphTargetInfluences[0]=o;const sw=clamp((o-.12)/.6),lift=e*sw*sw*(3-2*sw);w.g.rotation.set(-w.s*max(lift,-.62),0,-.16*o*sin(lift),'XYZ');w.g.position.z=w.s*(.060+.034*sm01(o/.9)+.022*4*o*(1-o)*(.35+.65*clamp(abs(e)))+.012*o*clamp(-lift/.6))}
  const inB=body.matrix.clone().invert(),o3=[0,0,0],lp=V(),clearTrunk=(p,g,sd)=>{lp.copy(p).applyMatrix4(inB);if(lp.x<-.2||lp.x>.15)return;slice(lp.x,o3);const a=(lp.y-o3[0])/(o3[1]+g),b=lp.z/(o3[2]+g),q=a*a+b*b;if(q>=1)return;const y=min(0,a),z=max(.35,b*sd)*sd,k=1/sqrt(y*y+z*z||1);lp.y=o3[0]+y*k*(o3[1]+g);lp.z=z*k*(o3[2]+g);p.copy(lp.applyMatrix4(body.matrix))}
  legs.forEach((l,j)=>{
   const f=s.feet[j],pelvis=V(-.012,-.030,l.s*.046).applyQuaternion(s.q).add(s.p)
   const ank=f.p.clone().add(V(0,.003,0)),R=TIB+TAR
   let d=ank.clone().sub(pelvis),n=d.length()
   const swing=clamp(n-R*.985,0,SWING)
   const hip=pelvis.clone().addScaledVector(d,swing/n)
   hip.y=max(.072,hip.y)
   l.upper.position.copy(pelvis)
   l.upper.visible=swing>.001
   l.upper.scale.y=Math.max(.001,swing+.026)
   l.upper.quaternion.setFromUnitVectors(Y,d.clone().normalize())
   d=ank.clone().sub(hip);n=d.length()
   info.reach=max(info.reach,n-R)
   if(n>R){ank.copy(hip).addScaledVector(d,R/n);d=ank.clone().sub(hip);n=d.length()}
   const r=clamp(n,.075,R*.996),ax=d.multiplyScalar(1/n)
   const k=(TIB*TIB-TAR*TAR+r*r)/(2*r),h=sqrt(max(0,TIB*TIB-k*k)),back=flat.clone().negate().lerp(fwd.clone().negate(),.3)
   back.addScaledVector(ax,-back.dot(ax)).normalize()
   const st=n/r,hock=hip.clone().addScaledVector(ax,k*(n>r?st:1)).addScaledVector(back,h),low=max(0,.053-hock.y),end=n<.075?hip.clone().addScaledVector(ax,.075):ank
   info.miss=max(info.miss,end.distanceTo(f.p.clone().add(V(0,.003,0))))
   hock.addScaledVector(V(0,0,l.s).applyQuaternion(s.q),low*.8);hock.y=max(.053,hock.y) // deep squat splays the hocks
   clearTrunk(hock,.017,l.s)
   const z=ax.clone().cross(back)
   l.tib.position.copy(hip);const ty=hock.clone().sub(hip);l.tib.scale.set(1,ty.length()/TIB,1);l.tib.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(ty.clone().normalize().cross(z).normalize(),ty.clone().normalize(),z.clone().normalize()))
   l.tar.position.copy(end);const u=hock.clone().sub(end);l.tar.scale.set(1,u.length()/TAR,1);u.normalize();const fx=u.clone().cross(z).normalize();if(fx.dot(flat)<0)fx.negate();l.tar.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(fx,u,fx.clone().cross(u)))
   l.foot.position.copy(end).add(V(0,-.008*(1-f.air),0))
   const ff=flat.clone().applyAxisAngle(Y,-l.s*.12),qa=basis(new T.Quaternion(),ff,Y),qb=f.td?basis(new T.Quaternion(),f.td,f.un):basis(new T.Quaternion(),fx.clone().addScaledVector(u,-.35),u)
   // Uncurl the toes before the shank reaches the ground.
   const curl=f.air*clamp((end.y-.018)/.1)
   l.foot.quaternion.copy(qa).slerp(qb,curl);l.m.morphTargetInfluences[0]=curl*.75
  })
 }
 info.solids={body,head,necks:hackle.joints.map((o,k)=>({o,r:NR(k/(SEG-1)*.95)-.008})),probe:{trunk:[body.children.find(c=>c.isMesh)],neck:[hackle.core],head:head.children.filter(c=>c.isMesh),foot:legs.map(l=>l.m),thigh:legs.map(l=>l.tib.children[0]),shank:legs.map(l=>l.tar.children[0])}}
 info.parts={neck:[hackle.hackle],wing:wings.map(w=>w.m),tail:tail.children.filter(o=>o.isMesh),body:body.children.filter(o=>o.isMesh).slice(1),thighFeathers:legs.map(l=>l.tib.children[1]),legs}
 return info
}
