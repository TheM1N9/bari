// Test the rendered meshes at every physics tick, including tucked feet,
// open wings, deforming flank feathers and the transfer into the tracked shot.
import assert from 'node:assert/strict'
import * as T from 'three'
import {world, shoot, LENGTH} from './src/film.js'
import {bird} from './src/bird.js'

const scene=new T.Scene(), rigs=[bird(scene,0),bird(scene,1)]
const v=new T.Vector3(), poses=world.frames[0].length
let minY=Infinity, minTime
for(let k=0;k<poses;k++){
  const s=world.frames.map(f=>f[k])
  for(const [i,rig] of rigs.entries()){
    rig.pose(s[i],s[1-i].head)
    assert(rig.miss<.001 && rig.reach<.001, 'Unreachable foot at '+s[i].t)
  }
  scene.updateMatrixWorld(true)
  scene.traverseVisible(o=>{
    if(!o.isMesh)return
    const m=o.matrixWorld.elements,attr=o.geometry.attributes.position
    for(let i=0;i<attr.count;i++){
      if(o.morphTargetInfluences)o.getVertexPosition(i,v)
      else v.fromBufferAttribute(attr,i)
      const y=v.x*m[1]+v.y*m[5]+v.z*m[9]+m[13]
      if(y<minY){minY=y;minTime=s[0].t}
      if(!Number.isFinite(y)||y<0)throw Error('Invalid mesh height at '+s[0].t)
    }
  })
}
console.log({poses,minY,minTime,maxTargetError:Math.max(...rigs.map(r=>r.miss))})

// All narrow layouts must include the same horizontal image as the film.
const wide=new T.PerspectiveCamera(),phone=new T.PerspectiveCamera()
for(let k=0;k<60*LENGTH;k++){
  shoot(wide,k/60,16/9)
  shoot(phone,k/60,5/4)
  assert(Math.abs(wide.projectionMatrix.elements[0]-phone.projectionMatrix.elements[0])<1e-8)
  assert(phone.projectionMatrix.elements[5]<=wide.projectionMatrix.elements[5])
}
console.log('Camera framing passed')
