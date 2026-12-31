// Replay a seeded match on both actual render rigs. Inspect the skeleton at
// 120 Hz and sample all visible mesh vertices every ten ticks by default.
import {Match,reseed} from './src/game.js'
import {bird} from './src/bird.js'
import * as T from 'three'
import assert from 'node:assert/strict'

const seed=Number(process.argv[2]||1000),stride=Number(process.argv[3]||10)
assert(Number.isInteger(stride)&&stride>0)
reseed(seed)
const scene=new T.Scene(),rigs=[0,1].map(i=>bird(scene,['abrasu','dega'][i],i)),v=new T.Vector3()
const m=new Match().start({cpu:['hard','hard']})
let minY=Infinity,peakMiss=0,sampled=0,part,time
while(m.phase!=='done'&&m.w.t<600){
 m.step()
 const s=m.w.now
 rigs.forEach((rig,i)=>{
  rig.pose(s[i],s[1-i].head)
  peakMiss=Math.max(peakMiss,rig.miss)
 })
 if(m.w.k%stride)continue
 sampled++
 scene.updateMatrixWorld(true)
 scene.traverseVisible(o=>{
  if(!o.isMesh)return
  const a=o.geometry.attributes.position,M=o.matrixWorld.elements
  for(let j=0;j<a.count;j++){
   if(o.morphTargetInfluences)o.getVertexPosition(j,v)
   else v.fromBufferAttribute(a,j)
   const y=v.x*M[1]+v.y*M[5]+v.z*M[9]+M[13]
   if(!Number.isFinite(y))throw Error('Invalid vertex height')
   if(y<minY){minY=y;part=o.geometry.index.count;time=m.w.t}
  }
 })
}
console.log({seed,sampled,minY,peakMiss,part,time})
assert.equal(m.phase,'done')
assert(minY>=0,'Visible surface below the ground')
assert(peakMiss<.001,'Unreachable foot target')
