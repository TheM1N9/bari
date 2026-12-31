import * as T from 'three'
import {PALE,RED,CAM,T0,T1} from './track.js'
// Assumed optics. The footage carries no lens data: 32 degree vertical field of view, camera .84 m up,
// looking 16 degrees down. This makes both birds a plausible size and puts the crowd about 6 m away.
export const LENS={fov:32,aspect:656/480,h:.84,z:2.1,pitch:-16}
export const RATE=100,rad=Math.PI/180,V=(...a)=>new T.Vector3(...a)
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>x*x*(3-2*x)
// Monotone cubic: follows every reading without overshooting between them.
export function curve(ts,ys){
 const n=ts.length,d=[],m=Array(n).fill(0)
 for(let i=0;i<n-1;i++)d[i]=(ys[i+1]-ys[i])/(ts[i+1]-ts[i])
 for(let i=1;i<n-1;i++)if(d[i-1]*d[i]>0){const a=ts[i]-ts[i-1],b=ts[i+1]-ts[i];m[i]=3*(a+b)/((2*b+a)/d[i-1]+(b+2*a)/d[i])}
 return t=>{
  if(t<=ts[0])return ys[0];if(t>=ts[n-1])return ys[n-1]
  let i=0;while(t>ts[i+1])i++
  const h=ts[i+1]-ts[i],u=(t-ts[i])/h,u2=u*u,u3=u2*u
  return ys[i]*(2*u3-3*u2+1)+m[i]*h*(u3-2*u2+u)+ys[i+1]*(3*u2-2*u3)+m[i+1]*h*(u3-u2)
 }
}
const col=(a,i)=>curve(a.map(r=>r[0]),a.map(r=>r[i])),pan=col(CAM,1),tilt=col(CAM,2)
export function aim(c,t){
 c.position.set(0,LENS.h,LENS.z);c.rotation.set((LENS.pitch+tilt(t))*rad,pan(t)*rad,0,'YXZ');c.updateMatrixWorld();return c
}
export const lens=()=>new T.PerspectiveCamera(LENS.fov,LENS.aspect,.05,40)
const probe=lens(),TOE=.012
const ray=(t,[u,v])=>{aim(probe,t);return V(u*2-1,1-2*v,.5).unproject(probe).sub(probe.position).normalize()}
const ground=(t,q)=>{const d=ray(t,q);return d.multiplyScalar((TOE-LENS.h)/d.y).add(probe.position)}
const plane=(t,q,z)=>{const d=ray(t,q);return d.multiplyScalar((z-LENS.z)/d.z).add(probe.position)}
export function project(t,p){aim(probe,t);const q=p.clone().project(probe);return [(q.x+1)/2,(1-q.y)/2]}

function solveBird(keys,nearRight){
 const ts=keys.map(k=>k[0])
 // 1. Feet on the ground give depth.
 const contact=q=>q&&q[2]!=='a'
 const hits=keys.map(k=>[3,4].map(i=>contact(k[i])?ground(k[0],k[i]):null))
 const zs=[],zt=[]
 keys.forEach((k,i)=>{const g=hits[i].filter(Boolean);if(k[11]){zs.push(LENS.z-k[11]);zt.push(k[0])}else if(g.length){zs.push(g.reduce((a,b)=>a+b.z,0)/g.length);zt.push(k[0])}})
 const smooth=zs.map((z,i)=>(z*2+(zs[i-1]??z)+(zs[i+1]??z))/4),depth=curve(zt,smooth)
 // 2. Body and head follow the measured screen point at that depth.
 const body=keys.map(k=>plane(k[0],k[1],depth(k[0])))
 const head=keys.map((k,i)=>plane(k[0],k[2],depth(k[0])-.17*Math.sin(k[5]*rad)*Math.cos(k[6]*rad)))
 // 3. Merge readings of the same footfall so a planted foot never slides.
 const feet=[0,1].map(j=>{
  const runs=[];let run=null
  keys.forEach((k,i)=>{
   const g=hits[i][j]
   if(!g){run=null;return}
   // A depth-only distance threshold can incorrectly join two short
   // steps. Also bound their separation in the original image.
   const last=run&&project(k[0],run.mean),mark=k[3+j]
   if(run&&g.distanceTo(run.mean)<.085&&Math.hypot((last[0]-mark[0])*656,(last[1]-mark[1])*480)<27){run.pts.push(g);run.b=k[0];run.mean=run.pts.reduce((a,p)=>a.add(p),V()).divideScalar(run.pts.length)}
   else{run={pts:[g],a:k[0],b:k[0],mean:g.clone()};runs.push(run)}
  })
  const air=keys.map((k,i)=>k[3+j]&&k[3+j][2]==='a'?{t:k[0],p:plane(k[0],k[3+j],depth(k[0])+(j?-.045:.045))}:null).filter(Boolean)
  air.forEach(a=>a.p.y=Math.max(TOE,a.p.y))
  return{runs,air}
 })
 const c=i=>col(keys,i),v3=a=>{const f=['x','y','z'].map(k=>curve(ts,a.map(p=>p[k])));return t=>V(f[0](t),f[1](t),f[2](t))}
 const B=v3(body),H=v3(head),[yaw,pitch,roll,spread,elev,flare]=[5,6,7,8,9,10].map(c)
 const at=t=>{
  const s={t,p:B(t),head:H(t),yaw:yaw(t)*rad,pitch:pitch(t)*rad,roll:roll(t)*rad,spread:spread(t),elev:elev(t)*rad,flare:flare(t)}
  s.q=new T.Quaternion().setFromEuler(new T.Euler(s.roll,s.yaw,s.pitch,'YZX'))
  const local=[0,1].map(j=>{
   const side=j?-1:1,{runs,air}=feet[j]
   const on=runs.find(r=>t>=r.a-1e-6&&t<=r.b+1e-6)
   if(on)return{p:on.mean.clone(),air:0,planted:on.a}
   const marks=[...runs.flatMap(r=>[{t:r.a,p:r.mean,g:1},{t:r.b,p:r.mean,g:1}]),...air].sort((a,b)=>a.t-b.t)
   let A=marks.filter(m=>m.t<=t).at(-1),Z=marks.find(m=>m.t>t)
   // Hidden in flight: tucked below the hips.
   const tuck=V(.035,-.17,(nearRight?side:-side)*.045).applyQuaternion(s.q).add(s.p);tuck.y=Math.max(TOE,tuck.y)
   if(!A)A={t:T0,p:Z.p,g:1};if(!Z)Z={t:T1,p:A.p,g:A.g}
   const span=Math.max(.001,Z.t-A.t),u=ease(clamp((t-A.t)/span)),p=A.p.clone().lerp(Z.p,u)
   const hidden=keys.some(k=>k[3+j]===null&&k[0]>A.t&&k[0]<Z.t)
   if(hidden)p.lerp(tuck,Math.min(1,Math.sin(Math.PI*clamp((t-A.t)/span))*1.6))
   else if(A.g&&Z.g)p.y+=Math.sin(Math.PI*u)*Math.min(.05,A.p.distanceTo(Z.p)*.45)
   // A screen reading marked airborne can intersect the estimated floor.
   // Give the recovering toes clearance between the two actual contacts.
   const before=runs.filter(r=>r.b<t).at(-1),after=runs.find(r=>r.a>t)??{a:T1,mean:Z.p}
   if(before&&after&&!hidden){
    const phase=clamp((t-before.b)/(after.a-before.b))
    const rise=Math.min(.04,(after.a-before.b)*.23,before.mean.distanceTo(after.mean)*.4)
    p.y=Math.max(p.y,TOE+rise*Math.sin(Math.PI*phase))
   }
   return{p,air:clamp((p.y-TOE)/.05),planted:null}
  })
  s.feet=nearRight?local:[local[1],local[0]] // [right,left]
  return s
 }
 return{keys,at,feet,depth}
}
export const pale=solveBird(PALE,true),red=solveBird(RED,false)
// Tail and hackle lag are simulated once from the solved motion, so scrubbing is repeatable.
export const N=Math.round((T1-T0)*RATE)
export const baked=[pale,red].map(b=>{
 let x=0,v=0,py=0,vy=0;const out=[]
 for(let k=0;k<=N;k++){
  const s=b.at(T0+k/RATE),dy=k?(s.p.y-py)*RATE:0,dp=k?(s.pitch-out[k-1].pitch)*RATE:0
  const force=-dp*7-dy*9;for(let j=0;j<4;j++){v+=(force-150*x-13*v)/RATE/4;x+=v/RATE/4}
  py=s.p.y;s.tail=clamp(x,-.5,.5);out.push(s)
 }
 return out
})
export const sample=(i,t)=>baked[i][clamp(Math.round((t-T0)*RATE),0,N)]
