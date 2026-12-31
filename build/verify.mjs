import {trial,rate,foot,colliders} from './model.js'
import assert from 'node:assert/strict'
let n=0,minY=1,drift=0
for(let s=235;s<=315;s+=5)for(let d=0;d<=70;d+=5)for(let g of [.15,.58,.95]){
 const f=trial(s/100,g,d/1000),last=f.at(-1)
 const c=last.contact
 assert(c>0&&last.impulse>0)
 assert(last.birds.every(b=>b.land>c&&b.u===0&&b.w===0&&b.v===0))
 for(const key of ['u','w']){
 const p=i=>f[i].birds.reduce((a,b)=>a+b.m*b[key],0)
 assert(Math.abs(p(c)-p(c-1)*Math.exp(-(key==='u'?.18:.22)/rate))<1e-9)
 }
 for(let k=0;k<f.length;k++){
  let [a,b]=f[k].birds
  assert(a.x<b.x)
  for(let q of [a,b]){
   assert([q.x,q.y,q.z,q.u,q.v,q.w,q.tilt].every(Number.isFinite))
   assert(q.y>.18)
   minY=Math.min(minY,q.y)
   if(q.age>0&&!q.land)continue
   for(let s of [-1,1]){
    const fp=foot(q,s,k/rate)
    if(k===0||q.land===k||q.u!==0||q.w!==0||fp.y>.009001)continue
    const prev=foot(f[k-1].birds[q.i],s,(k-1)/rate)
    if(prev.y>.009001)continue
    drift=Math.max(drift,Math.hypot(fp.x-prev.x,fp.z-prev.z))
   }
  }
 }
 n++
}
assert(drift<.00001)
console.log(n,'trials passed. Lowest body centre',minY,'max planted drift per step',drift)
