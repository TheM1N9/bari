import {bird} from './plumage.js'
import {trial,rate,smooth} from './model.js'
import * as T from 'three'
import fs from 'node:fs'
fs.mkdirSync('data',{recursive:true})
const scene=new T.Scene(),poses=[bird(scene,0),bird(scene,1)],obs=[]
scene.traverse(o=>{if(o!==scene)obs.push(o)})
let meta=obs.map((o,i)=>{
 const data={parent:obs.indexOf(o.parent),id:i,mesh:!!o.geometry,keys:[],bird:i<obs.length/2?'Dega':'Kaki Nemali'}
 if(o.geometry){
  const save=(name,a)=>fs.writeFileSync('data/'+i+name,Buffer.from(a.buffer,a.byteOffset,a.byteLength))
  for(let [name,attr] of Object.entries(o.geometry.attributes))save(name,attr.array)
  save('tris',new Uint32Array(o.geometry.index.array))
  data.feathers=!!o.geometry.attributes.plumeUV
 }
 return data
})
const f=trial()
for(let k=0;k<f.length;k+=4){
 const [a,b]=f[k].birds
 poses[0](a,k/rate,b.x-a.x);poses[1](b,k/rate,b.x-a.x)
 obs.forEach((o,i)=>{if(!o.isMesh)meta[i].keys.push([...o.position.toArray(),o.quaternion.w,o.quaternion.x,o.quaternion.y,o.quaternion.z,...o.scale.toArray()])})
}
fs.writeFileSync('data/scene.json',JSON.stringify(meta))
