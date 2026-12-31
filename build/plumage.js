import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {foot,stroke,smooth,clamp} from './model.js'
const {sin,cos,PI:P,abs,sqrt,max,min}=Math
let seed=72
export const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
export const V=(...args)=>new T.Vector3(...args)
export function add(p,m,x=0,y=0,z=0){p.add(m);m.position.set(x,y,z);return m}
export const group=(p,...at)=>add(p,new T.Group(),...at)
const color=c=>new T.Color(c)
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,side:T.DoubleSide})
let pigment
export function plumageMap(tex){pigment=tex}
const quill=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.10,side:T.DoubleSide})
// Barbs follow each bent vane's UVs. Narrow split tips and shaft reflections
// vary along the length, while the geometry defines the overlapping edges.
quill.onBeforeCompile=s=>{
 s.uniforms.pigment={value:pigment}
 s.vertexShader='attribute vec2 plumeUV; varying vec2 albedo; varying vec2 coord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n coord=uv;albedo=plumeUV;')
 s.fragmentShader='uniform sampler2D pigment; varying vec2 albedo; varying vec2 coord;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 float x=abs(coord.x),y=coord.y;
 float phase=y-.14*x-.05*x*x;
 float grain=fract(52.982*fract(floor(phase*81.)*.06711056));
 float barbs=sin(phase*446.+grain*2.)*.14;
 float shaft=(1.-smoothstep(.004,.056,x))*(1.-y*.88);
 diffuseColor.rgb*= (.33+.99*smoothstep(.1,.95,y))*(1.0+barbs+grain*.19-.55*x*x*x);
 diffuseColor.rgb+=vec3(.072,.05,.032)*shaft;
 if(albedo.y>0.){
   vec3 sampleColor=texture2D(pigment,albedo).rgb;
   float value=dot(sampleColor,vec3(.34,.55,.11));
   float luminance=dot(diffuseColor.rgb,vec3(.34,.55,.11));
   float variation=clamp((value+.013)/(luminance+.022),.42,2.1);
   diffuseColor.rgb=mix(diffuseColor.rgb*variation,sampleColor*.92,.42);
 }
 
 `)
}
function surface(p,g,m){
 let o=add(p,new T.Mesh(g,m));o.castShadow=true;o.receiveShadow=true;return o
}
function batch(parent,patchUV){
 let solids=[],points=[],cols=[],uv=[],indices=[]
 function solid(g,c,x,y,z,a,b,d,r=0,ry=0){
  g.scale(a,b,d);g.rotateZ(r);g.rotateY(ry);g.translate(x,y,z)
  const C=color(c),t=[]
  for(let i=0;i<g.attributes.position.count;i++){const f=.89+.18*rand();t.push(C.r*f,C.g*f,C.b*f)}
  g.setAttribute('color',new T.Float32BufferAttribute(t,3));solids.push(g)
 }
 function oval(c,x,y,z,a,b,d,r=0,n=12,ry=0){solid(new T.SphereGeometry(1,n,Math.max(5,n/2)),c,x,y,z,a,b,d,r,ry)}
 function line(c,pts,r,n=7){solid(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,7,false),c,0,0,0,1,1,1)}
 function feather(c,path,wide,w,sharp=.68,steps=8){
  let start=points.length/3,C=color(c).multiplyScalar(.52+rand()*.92),edge=rand()*.1
  for(let j=0;j<=steps;j++){
   const t=j/steps,v=path(t),tangent=path(t+.001).sub(path(t-.001)).normalize()
   const axis=typeof wide==='function'?wide(t):wide
   const normal=tangent.clone().cross(axis).normalize(),side=normal.clone().cross(tangent).normalize()
   const width=w*(.02+Math.pow(Math.max(0,sin(P*(.14+.86*t))),sharp))*(1+edge*(rand()-.5))
   for(let k=-1;k<=1;k++){
    const pt=v.clone().addScaledVector(side,width*k).addScaledVector(normal,(k?0:width*.44))
    points.push(pt.x,pt.y,pt.z);cols.push(C.r,C.g,C.b);uv.push(k,t)
   }
   const q=start+3*j
   if(j)for(let a=q-3;a<q-1;a++)indices.push(a,a+3,a+1,a+1,a+3,a+4)
  }
  // Separated barb tips follow the main vane, with breaks along its edges.
  if(steps>=7){
   for(let u=0;u<(steps>10?12:5);u++){
    const edgeSide=u%2?1:-1,frac=(.43+.54*rand()),cut=.08+.16*rand()
    let first=points.length/3,shade=.65+rand()*.73
    for(let k=0;k<3;k++){
     const j=k/2,t=min(1.046,frac+cut*j)
     const pos=path(t),dir=path(t+.001).sub(path(t-.001)).normalize()
     const axis=typeof wide==='function'?wide(t):wide
     const normal=dir.clone().cross(axis).normalize(),side=normal.clone().cross(dir).normalize()
     const width=w*(.02+Math.pow(max(0,sin(P*(.14+.86*frac))),sharp))
     for(let edge of [-1,1]){
      const pt=pos.clone().addScaledVector(side,width*edgeSide*(.63+j*.46)+edge*(1.04-j)*.00046).addScaledVector(normal,width*.13)
      points.push(pt.x,pt.y,pt.z);cols.push(C.r*shade,C.g*shade,C.b*shade);uv.push(edgeSide*.87,min(t,1))
     }
     let a=first+2*k
     if(k)indices.push(a-2,a,a-1,a-1,a,a+1)
    }
   }
  }
 }
 function bake(){
  if(solids.length)surface(parent,mergeGeometries(solids),material)
  if(points.length){
   let g=new T.BufferGeometry()
   for(let [name,arr,size] of [['position',points,3],['color',cols,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
   let map=[]
   for(let i=0;i<points.length;i+=3){
    let [u,v]=patchUV?patchUV(points[i],points[i+1],points[i+2],uv[i/3*2],uv[i/3*2+1]):[0,591]
    map.push(u/1050,1-v/591)
   }
   g.setAttribute('plumeUV',new T.Float32BufferAttribute(map,2))
   g.setIndex(indices);g.computeVertexNormals();surface(parent,g,quill)
  }
  solids=[];points=[];cols=[];indices=[];uv=[]
 }
 return {oval,line,feather,bake}
}
function face(parent,i){
 const {oval,line,bake}=batch(parent)
 const red=0xb42622,skin=0x96191a
 oval(i?0x181820:0x782212,-.01,.001,0,.048,.036,.035,0,28)
 oval(red,.01,0,0,.047,.035,.033,0,32)
 oval(skin,.005,-.027,0,.029,.014,.022,.15)
 for(let j=0;j<9;j++){
  let x=-.033+j*.01,r=.006+.008*sin(j*.39)
  oval(0xc4211b,x,.03+sin(j*.38)*.008,0,.011,r,.009,.4)
  for(let k=0;k<8;k++)oval(0xbc1719,x+.004*rand(),.03+sin(j*.38)*.008+r*rand(),(rand()-.5)*.017,.004,.004,.003,0,8)
 }
 for(let s of [-1,1]){
  for(let k=0;k<230;k++){
   const x=rand()*2-1,y=rand()*2-1
   if(x*x+y*y>1)continue
   oval(rand()>.5?red:skin,.01+.047*x,.035*y,s*.033*sqrt(1-x*x-y*y),.0024,.0024,.002,0,6)
  }
  oval(0x4d1910,.016,.007,.030*s,.012,.012,.005,0,18)
  oval(0xc37622,.017,.007,.033*s,.0088,.0088,.0045,0,24)
  oval(0x110e0c,.018,.007,.037*s,.0057,.006,.002,0,20)
  oval(0xfff5dd,.020,.010,.039*s,.0016,.0016,.0016)
  oval(0x9a1813,.017,.019,s*.029,.022,.0056,.005,-.22)
  oval(0x741414,-.016,-.003,s*.031,.008,.007,.004)
  oval(0xbd241b,.026,-.03,s*.012,.012,.016,.006,.2)
  line(0x4a2a18,[V(.027,-.01,s*.019),V(.058,-.008,s*.011),V(.081,-.02,0)],.0022)
 }
 // Curved upper and lower mandibles.
 for(let j=0;j<2;j++){
  for(let k=0;k<18;k++){
   let t=k/18,r=1-t**1.45
   oval(j?0xc9914a:k<7?0xa66932:0xf1c373,.035+t*(j?.043:.051),(j?-.016:-.002)-.019*t**3+(j?.011*t:.003*t),0,.007*r+.002,(j?.006:.012)*r+.001,.020*r+.0006,0,14)
  }
  oval(0x42211a,.049,.004,j?-.015:.015,.005,.002,.002,-.05)
 }
 bake()
}
function limb(p,s,i){
 const upper=group(p),shin=group(p),pad=group(p)
 let thigh=batch(upper,(x,y,z)=>i?[813+y*97+x*110,270+y*315]:[243-y*371+x*140,306+y*286]),calf=batch(shin),digits=batch(pad)
 let leg=i?0xb68b4f:0xcb9049,under=i?0x18191e:0x321e1a
 thigh.oval(under,0,.05,0,.038,.084,.033)
 thigh.oval(under,0,.102,0,.022,.05,.020)
 for(let k=0;k<65;k++){
  let a=P*2*k/65
  thigh.feather(i?0x272633:k%3?0x461f16:0x70311c,t=>V((.054-.033*t)*sin(a),.012+.14*t,(.047-.025*t)*cos(a)),V(cos(a),0,-sin(a)),.009)
 }
 thigh.bake()
 calf.oval(0xa97839,0,.072,0,.009,.081,.009)
 calf.oval(leg,0,0,0,.015,.018,.015)
 for(let j=0;j<26;j++){
  let t=j/25,r=.0125+.002*cos(t*2*P)
  calf.oval(leg,0,t*.144,0,r*(1-.28*t**7),.005,r,-.08*sin(j),10)
 }
 calf.bake()
 digits.oval(leg,0,.003,0,.02,.011,.016)
 for(let j of [-1,0,1,2]){
  let dx=j===2?-.04:j===0?.084:.057,dz=j===2?-.01*s:j*.048
  for(let k=0;k<=11;k++){
   let t=k/11,r=.008-.003*t
   digits.oval(leg,t*dx,.004*sin(t*P),t*dz,r*1.3,r,r,0,8)
  }
  digits.line(0x72573a,[V(dx,0,dz),V(dx*1.12,-.001,dz*1.1),V(dx*1.19,-.006,dz*1.15)],.0025)
 }
 digits.bake()
 const align=(g,a,b,l)=>{g.position.copy(a);g.scale.y=a.distanceTo(b)/l;g.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())}
 return (b,t)=>{
  const f=foot(b,s,t),tip=V(f.x-b.x,f.y-b.y,f.z-b.z).applyAxisAngle(V(0,1,0),-p.rotation.y)
  const hip=V(.004+.25*tip.x,-.019,s*.047),d=hip.distanceTo(tip),bend=sqrt(max(.00016,.171**2-.25*d*d))
  const joint=hip.clone().lerp(tip,.5).addScaledVector(V(tip.y-hip.y,hip.x-tip.x,0).normalize(),bend)
  align(upper,hip,joint,.15);align(shin,joint,tip,.15)
  pad.position.copy(tip);pad.rotation.set(0,(i?P:0)-p.rotation.y-s*.24,f.pitch,"YXZ")
 }
}
export function bird(scene,i){
 const root=group(scene),body=group(root),neck=group(body,.114,.037),head=group(neck,.205,.006),tail=group(body,-.133,.021)
 const base=i?0x212934:0x532716,back=i?0x253045:0x963719,mid=i?0x222c3a:0xbf490d,glow=i?0x35404e:0xff8b15
 let B=batch(body,(x,y,z)=>i?[789-x*292,239-y*285]:[270+x*300,269-y*284]),
 N=batch(neck,(x,y,z)=>i?[705-x*440,224-y*209-x*37]:[386+x*429,231-y*281-x*15]),
 D=batch(tail,(x,y,z,c,t)=>i?[905+43*t+7*c,211-31*sin(t*P)+26*t+8*c]:[123-61*t+6*c,264-36*sin(t*P)+16*t+8*c])
 B.oval(base,0,0,0,.192,.094,.088,0,28)
 // Overlapping mantle, saddle and breast tracts following the torso.
 for(let r=0;r<10;r++)for(let k=0;k<32;k++){
  let a=P*2*(k+.5*(r%2)+.23*rand())/32,u=.19+r*.241+.07*rand(),q=.61+.16*rand(),upper=cos(a)>.5
  let c=upper?(r>5?rand()<.5?glow:mid:back):base
  B.feather(c,t=>{
   let l=u+t*q,f=sin(l)*(.99+.17*t)*(.88+.19*cos(l))
   return V(.197*cos(l)-.022*t,f*.113*cos(a)-.014*t*t+.031*cos(l),f*.102*sin(a))
  },V(0,-sin(a),cos(a)),upper?.016:.021,upper?.8:.52,6)
 }
 B.bake()
 N.oval(mid,.07,0,0,.113,.051,.051,0,24)
 N.oval(mid,.14,0,0,.063,.038,.037)
 for(let r=0;r<9;r++)for(let k=0;k<47;k++){
  let a=2*P*(k+.5*(r%2)+.53*rand())/47,x=.192-.018*r+rand()*.014,len=.069+.008*r+.044*rand()
  let c=cos(a)<-.42?base:rand()<.47?glow:mid
  N.feather(c,t=>{
   let rad=.023+.004*r+.028*t+.016*t*t*(.55+cos(a))
   return V(x-len*t,cos(a)*rad-.016*t*t+.006*sin(t*P),sin(a)*rad)
  },V(0,-sin(a),cos(a)),.006+r*.00062,1.02,8)
 }
 for(let s of [-1,1])for(let k=0;k<65;k++){
  let a=rand()*1.75,start=.155+rand()*.048,L=.089+rand()*.117
  N.feather(rand()<.32?glow:mid,t=>{
   let r=.023+t*.072
   return V(start-t*L,r*cos(a)+.019*sin(t*P)-.042*t*t,s*r*sin(a))
  },V(0,-sin(a),s*cos(a)),.006,.93)
 }
 N.bake();face(head,i)
 const wings=[],legs=[]
 for(let s of [-1,1]){
  legs.push(limb(root,s,i))
  for(let k=0;k<22;k++){
   const q=k/22,L=.29-.135*q+rand()*.061,H=.134-.103*q+rand()*.051,drop=.066+.151*rand()-.044*q,curl=.009+.053*rand()
   D.feather([0x12232a,0x216074,0x20344a,0x11171b,0x0b1118][k%5],t=>V(-L*sin(1.59*t)+curl*t**5,H*sin(P*t*1.03)-drop*abs(t)**2.9,s*(.009+.061*q+.021*sin(P*t)*q+.006*sin(6*t))),t=>V(-s*t,s*(1-t),.31),.011+.012*rand(),.65,19)
  }
  let shoulder=group(body,.077,.039,s*.082),fan=group(shoulder),cover=batch(shoulder,(x,y,z)=>i?[770-x*422,225-y*357-x*96]:[316+x*408,240-y*357-x*77]),primary=batch(fan)
  cover.oval(back,-.068,-.018,s*.013,.109,.054,.028,.23,24)
  for(let r=0;r<7;r++)for(let k=0;k<13;k++){
   let q=k/13,a=.35+q*2.4,phi=.28+r*.29+rand()*.11
   let c=r>3?(i?0x1d2732:0x321913):q>.64?base:back
   cover.feather(c,t=>{
    let u=phi+t*.93
    return V(-.058+.132*cos(u)-t*.018,-.018+.073*sin(u)*cos(a)-.034*t,s*(.013+.044*sin(u)*sin(a)+.023*t))
   },V(0,-sin(a),s*cos(a)),.015,.43,7)
  }
  cover.bake()
  for(let k=0;k<19;k++){
   let q=k/18,a=.05+1.58*q,l=.211+.215*sin(q*2.26)+rand()*.029
   primary.feather([base,i?0x233041:0x64331b,0x26222a,back][k%4],t=>V(-l*t*cos(a)-.092*t*t,-.012-.023*t-.032*q*t*t,s*(l*t*sin(a)+.008)),V(s*sin(a),0,cos(a)),.033,.32,12)
  }
  for(let j=0;j<3;j++)for(let k=0;k<22;k++){
   const q=(k+rand()*.38)/22,a=.04+q*1.53,l=(.31-.064*j)*(.66+.38*sin(q*2.3))+.016*rand()
   for(let sign of [1,-1])primary.feather(j===2?back:k%2?base:i?0x344159:0x803920,t=>V(-l*t*cos(a)-.044*t*t,-.016-.025*t+sign*(.013+.011*j+.023*sin(t*P)),s*(l*t*sin(a)+.013)),V(s*sin(a),0,cos(a)),.021,.42)
  }
  primary.bake();wings.push({s,shoulder,fan})
 }
 // Saddle feather transition across the base of the tail.
 for(let s of [-1,1])for(let k=0;k<52;k++){
  let q=k/52,w=.074*rand(),l=.119+rand()*.072,dy=rand()*.017
  B.feather(q>.62?base:q>.12&&rand()<.55?mid:glow,t=>V(-.06-w-t*l,.070-.061*q+dy+.019*sin(t*P)-(.100+.055*q)*t*t,s*(.006+.07*q+.022*sin(t*P)+.018*t)),V(0,s*(.05+q),1-q),.010,.85)
 }
 B.bake();D.bake()
 return (b,t,gap)=>{
  let age=b.age,land=b.land===null?-1:t-b.land/240
  let lift=smooth(-.07,.095,age)*(land<0?1:1-smooth(0,.24,land)),beat=max(stroke(age),.15-smooth(.245,.51,b.y)*1.2)
  root.position.set(b.x,b.y,b.z);root.rotation.y=(i?P:0)+(.05+i*.12)*cos(3*t+i)*(.95-lift)
  body.rotation.z=b.tilt+.135;body.rotation.x=.045*sin(t*11+i)
  let duck=smooth(.04,.32,t-i*.09)*(1-smooth(.65,.88,t-i*.09)),pull=1-smooth(.48,.815,gap)
  let angle=.16+.093*i-.14*duck+.052*sin(t*8+i)+.085*sin(t*3+i)+pull*1.03
  neck.rotation.z=angle-body.rotation.z;neck.scale.x=1.062-lift*.15-.07*smooth(.84,.72,gap);head.scale.x=1/neck.scale.x
  head.rotation.z=-angle-.125-.11*duck+.04*sin(t*17+i)
  head.rotation.y=.13*sin(5*t+i)
  tail.rotation.z=-.67*b.tilt+.036*sin(8*t+i)+.015-.17*lift-.32*smooth(.327,.23,b.y)
  tail.rotation.y=.08*sin(6*t+i);tail.scale.set(.865,.87+.14*lift*smooth(.34,.49,b.y),1)
  for(let {s,shoulder,fan} of wings){
   shoulder.rotation.x=-s*lift*(.41+1.27*beat)
   shoulder.rotation.z=.24+lift*(-.32-.515*beat)
   fan.scale.set(.55+.45*lift,.52+.48*lift,.05+lift*.95)
   fan.rotation.y=-s*(1-lift)*.11
  }
  legs.forEach(fn=>fn(b,t))
 }
}
