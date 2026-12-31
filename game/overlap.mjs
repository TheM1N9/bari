// Independent check on the drawn models: how deep do solid parts of one bird sit inside the other?
// Solid = trunk, neck core, skull, beak, feet. Loose feathers are not counted.
import * as T from 'three'
import assert from 'node:assert/strict'
import {Match,reseed} from './src/game.js'
import {bird} from './src/bird.js'
const N=+(process.argv[2]||8),L=process.argv[3]||'normal',scene=new T.Scene(),rigs=[bird(scene,'abrasu',0),bird(scene,'dega',1)],v=new T.Vector3(),inv=new T.Matrix4()
// Trunk outline, copied from the model: x, centre height, half height, half width.
const P=[[-.205,.040,.012,.012],[-.155,.034,.044,.040],[-.085,.018,.072,.060],[-.01,.004,.088,.074],[.06,0,.089,.076],[.115,.014,.070,.062],[.158,.040,.038,.036]]
const trunkDepth=p=>{if(p.x<=P[0][0]||p.x>=P[6][0])return 0;let j=0;while(p.x>P[j+1][0])j++;const a=P[j],b=P[j+1],u=(p.x-a[0])/(b[0]-a[0]),m=k=>a[k]+(b[k]-a[k])*u,q=Math.hypot((p.y-m(1))/m(2),p.z/m(3));return q>=1?0:(1-q)*Math.min(m(2),m(3))}
assert(Number.isInteger(N)&&N>0)
// The world transforms are fixed for a sample. Reuse the joint positions
// for all the vertices instead of recomputing each hierarchy per vertex.
const local=new T.Vector3(),head=new T.Vector3()
const parts=rigs.map(r=>r.solids),stat={};let frames=0,bad=0,worst=0,at='';const ev=[]
for(let g=0;g<N;g++){reseed(500+g*977);const m=new Match();m.start({cpu:[L,L]});let k=0
 while(m.phase!=='done'&&k++<120*400){m.step();if(m.phase!=='fight'||k%4)continue;const s=m.w.now;if(s[0].p.distanceTo(s[1].p)>1.05){frames++;continue}
  rigs.forEach((r,i)=>r.pose(s[i],s[1-i].head));scene.updateMatrixWorld(true);frames++;let d=0,w=''
  for(let i=0;i<2;i++){const A=parts[i],B=parts[1-i];inv.copy(B.body.matrixWorld).invert()
   head.setFromMatrixPosition(B.head.matrixWorld)
   for(const b of B.necks)(b.point??=new T.Vector3()).setFromMatrixPosition(b.o.matrixWorld)
   for(const[n,list]of Object.entries(A.probe))for(const o of list){const c=o.geometry.attributes.position.count,st=Math.max(1,Math.floor(c/60));for(let q=0;q<c;q+=st){o.getVertexPosition(q,v).applyMatrix4(o.matrixWorld);const y=trunkDepth(local.copy(v).applyMatrix4(inv));if(y>d){d=y;w=n+' in trunk'}
     for(const b of B.necks){const e=b.r-v.distanceTo(b.point);if(e>d){d=e;w=n+' in neck'}}const e=.026-v.distanceTo(head);if(e>d){d=e;w=n+' in head'}}}}
  if(d>.004){bad++;stat[w]=stat[w]||[0,0];stat[w][0]++;stat[w][1]=Math.max(stat[w][1],d);if(d>worst){worst=d;at=`match ${g} t ${m.w.t.toFixed(2)} ${m.w.b.map(b=>b.state)} ${w}`}ev.push([d,g,m.w.t.toFixed(2),w,m.w.b.map(b=>b.state+(b.air?'^':'')).join('/'),m.w.b[0].dist().toFixed(2),m.w.b.map(b=>b.feet.map(f=>f.air.toFixed(1)).join(',')).join(' ')])}}
 assert.equal(m.phase,'done','Timed out during match '+g)
}
assert(frames>0)
console.log(`${frames} fight frames, ${bad} with solid parts overlapping by over 4 mm (${(bad/frames*100).toFixed(1)}%), worst ${(worst*100).toFixed(1)} cm: ${at}`);for(const[k,x]of Object.entries(stat).sort((a,b)=>b[1][0]-a[1][0]))console.log('  ',k.padEnd(18),String(x[0]).padStart(5),'frames, deepest',(x[1]*100).toFixed(1),'cm')
if(process.argv.includes('list'))for(const e of ev.sort((a,b)=>b[0]-a[0]).slice(0,24))console.log(e.map(x=>typeof x==='number'?+x.toFixed(3):x).join(' | '))
if(process.argv.includes('assert')&&(worst>.035||bad/frames>.01))process.exit(1)
