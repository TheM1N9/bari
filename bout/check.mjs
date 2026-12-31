import assert from 'node:assert/strict'
import {build,dot,RING} from './src/fight.js'
import {HZ} from './src/sim.js'
const w=build(),[A,B]=w.frames,f=x=>x.toFixed(2)
console.log('t | pale x z y pitch yaw edge | red | gap')
for(let t=0;t<=41;t+=+(process.argv[2]||1)){const k=Math.round(t*HZ),a=A[k],b=B[k],e=s=>f(s.p.x*.6-s.p.z*.8);console.log(f(t),'|',f(a.p.x),f(a.p.z),f(a.p.y),(a.pitch*57.3).toFixed(0),(a.yaw*57.3).toFixed(0),e(a),'|',f(b.p.x),f(b.p.z),f(b.p.y),(b.pitch*57.3).toFixed(0),(b.yaw*57.3).toFixed(0),e(b),'|',f(Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z)))}
let bad=0,slip=0,jump=[0,0],neck=[9,0];for(const F of w.frames)for(let k=1;k<F.length;k++){const s=F[k],p=F[k-1];if(![s.p.x,s.p.y,s.p.z,s.head.x,s.head.y,s.tail,s.yaw].every(Number.isFinite))bad++;const d=s.p.distanceTo(p.p)*HZ;if(d>jump[0])jump=[d,k/HZ];const n=s.p.distanceTo(s.head);neck=[Math.min(neck[0],n),Math.max(neck[1],n)];s.feet.forEach((q,j)=>{const g=p.feet[j];if(q.air<1e-6&&g.air<1e-6)slip=Math.max(slip,q.p.distanceTo(g.p)*1000)})}
console.log({bad,'max planted slip mm/tick':+slip.toFixed(2),'peak speed':jump,neck});const c={};w.events.forEach(e=>c[e.type]=(c[e.type]||0)+1);console.log(c);console.log('hits',w.events.filter(e=>e.type==='hit').map(e=>f(e.t)+(e.i?'R':'P')).join(' '),'launch',w.events.filter(e=>e.type==='launch').map(e=>f(e.t)+(e.i?'R':'P')).join(' '),'land',w.events.filter(e=>e.type==='land').map(e=>f(e.t)+(e.i?'R':'P')).join(' '))

assert.equal(bad,0)
assert(slip<.001,'Planted foot moved')
assert.equal(c.launch,c.land)
assert(dot(A.at(-1).p)<RING && dot(B.at(-1).p)>RING)
