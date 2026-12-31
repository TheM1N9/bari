import {bird} from './plumage.js'
import {trial} from './model.js'
import * as T from 'three'
let scene=new T.Scene(),birds=[bird(scene,0),bird(scene,1)]
let t=0
scene.traverse(o=>{if(o.isMesh){o.name='mesh'+t++;o.geometry.computeBoundingBox();if(!isFinite(o.geometry.boundingBox.min.y))throw new Error('NaN')}})
let clips={}
for(let speed of [2.35,2.7,3.15]){
let f=trial(speed)
for(let k=0;k<=768;k+=3){
let [a,b]=f[k].birds
birds[0](a,k/240,b.x-a.x);birds[1](b,k/240,b.x-a.x)
scene.updateMatrixWorld()
scene.traverse(o=>{
 if(!o.isMesh)return
 let m=o.matrixWorld.elements,A=o.geometry.attributes.position.array
 if(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).min.y>0)return
 let y=2;for(let i=0;i<A.length;i+=3)y=Math.min(y,m[1]*A[i]+m[5]*A[i+1]+m[9]*A[i+2]+m[13])
 if(y<-.002&&(!clips[o.name]||clips[o.name].y>y))clips[o.name]={y,k,speed}
})
}
}
console.log(t,clips)
