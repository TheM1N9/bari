// Projects the solved 3D motion back through the solved camera and compares it with the readings.
import {pale,red,project,baked,N,RATE} from './src/solve.js'
import {T0} from './src/track.js'
import assert from 'node:assert/strict'
const W=656,H=480,stat=a=>{a.sort((x,y)=>x-y);return{n:a.length,mean:+(a.reduce((s,x)=>s+x,0)/a.length).toFixed(1),p90:+a[a.length*.9|0].toFixed(1),max:+a.at(-1).toFixed(1)}}
const px=(q,m)=>Math.hypot((q[0]-m[0])*W,(q[1]-m[1])*H)
for(const [name,b,near] of [['pale',pale,0],['red',red,1]]){
 const e={body:[],head:[],feetSeen:[],feetInferred:[]},reach=[],neck=[]
 for(const k of b.keys){
  const s=b.at(k[0]);e.body.push(px(project(k[0],s.p),k[1]));e.head.push(px(project(k[0],s.head),k[2]))
  for(const j of [0,1]){const m=k[3+j];if(m&&px(project(k[0],s.feet[j?1-near:near].p),m)>24)console.log('  outlier',name,k[0],j?'far':'near',px(project(k[0],s.feet[j?1-near:near].p),m).toFixed(0)+' px');if(m)e[m[2]==='i'?'feetInferred':'feetSeen'].push(px(project(k[0],s.feet[j?1-near:near].p),m))}
 }
 const st=baked[name==='pale'?0:1]
 let slide=0,vmax=0,ymax=0,ymin=9
 for(let k=0;k<=N;k++){const s=st[k];assert([s.p.x,s.p.y,s.p.z,s.head.x,s.tail,...s.feet.flatMap(f=>[f.p.x,f.p.y,f.p.z])].every(Number.isFinite))
  ymax=Math.max(ymax,s.p.y);ymin=Math.min(ymin,s.p.y);assert(s.feet.every(f=>f.p.y>=.0119))
  if(k){vmax=Math.max(vmax,s.p.distanceTo(st[k-1].p)*RATE);s.feet.forEach((f,i)=>{const g=st[k-1].feet[i];if(f.planted!==null&&f.planted===g.planted)slide=Math.max(slide,f.p.distanceTo(g.p))})}
 }
 assert(slide<1e-6);console.log(name,b.keys.length,'keys. Reprojection error in source pixels (656x480):');for(const k in e)if(e[k].length)console.log('  ',k,stat(e[k]))
 console.log('   body height',ymin.toFixed(2),'to',ymax.toFixed(2),'m, peak body speed',vmax.toFixed(1),'m/s, planted-foot slip within a step',slide.toFixed(4),'m')
 if(process.argv[2])for(const k of b.keys){const s=b.at(k[0]);console.log(k[0],[s.p.x,s.p.y,s.p.z,s.p.distanceTo(s.head)].map(x=>x.toFixed(2)).join(' '),'| R',s.feet[0].p.toArray().map(x=>x.toFixed(2)).join(' '),'| L',s.feet[1].p.toArray().map(x=>x.toFixed(2)).join(' '))}
}

// The same motion on the real rig: legs must reach their feet and nothing may sink into the ground.
const {bird}=await import('./src/bird.js'),T=await import('three'),v=new T.Vector3()
const scene=new T.Scene(),rigs=[bird(scene,0),bird(scene,1)];let tris=0;scene.traverse(o=>{if(o.isMesh)tris+=o.geometry.index.count/3})
const over=[[],[]],miss=[[],[]],low={y:Infinity},sunk=new Set()
for(let k=0;k<=N;k++){const s=[baked[0][k],baked[1][k]];rigs.forEach((b,i)=>{b.reach=b.miss=0;b.pose(s[i],s[1-i].head);over[i].push(b.reach);miss[i].push(b.miss)})
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{if(!o.isMesh)return;const n=o.geometry.attributes.position.count;for(let i=0;i<n;i++){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);if(v.y<0)sunk.add(k);if(v.y<low.y)Object.assign(low,{part:o.geometry.index.count+(o.morphTargetInfluences?' morph':''),y:v.y,t:T0+k/RATE,bird:o.parent.parent.parent===rigs[0].root||o.parent.parent===rigs[0].root||o.parent===rigs[0].root?'pale':'red'})}})}
over.forEach((a,i)=>console.log(['pale','red'][i],'leg overreach: frames',a.filter(x=>x>.005).length+'/'+a.length,'max',(Math.max(...a)*100).toFixed(1),'cm'))
miss.forEach((a,i)=>console.log(['pale','red'][i],'foot misses solved target: frames',a.filter(x=>x>.01).length+'/'+a.length,'max',(Math.max(...a)*100).toFixed(1)+' cm'))
console.log('lowest vertex',low,'triangles',tris|0)
console.log('poses with any vertex below ground:',sunk.size,[...sunk].map(k=>(T0+k/RATE).toFixed(2)).join(' '))

assert.equal(sunk.size,0);assert(Math.max(...over.flat())<.005);assert(Math.max(...miss.flat())<.001)
