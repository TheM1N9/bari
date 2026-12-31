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
  for(const j of [0,1]){const m=k[3+j];if(m)e[m[2]==='i'?'feetInferred':'feetSeen'].push(px(project(k[0],s.feet[j?1-near:near].p),m))}
 }
 const st=baked[name==='pale'?0:1]
 let slide=0,vmax=0,ymax=0,ymin=9
 for(let k=0;k<=N;k++){const s=st[k];assert([s.p.x,s.p.y,s.p.z,s.head.x,s.tail,...s.feet.flatMap(f=>[f.p.x,f.p.y,f.p.z])].every(Number.isFinite))
  ymax=Math.max(ymax,s.p.y);ymin=Math.min(ymin,s.p.y);assert(s.feet.every(f=>f.p.y>=.0119))
  if(k){vmax=Math.max(vmax,s.p.distanceTo(st[k-1].p)*RATE);s.feet.forEach((f,i)=>{const g=st[k-1].feet[i];if(!f.air&&!g.air&&f.p.y<.0121&&g.p.y<.0121)slide=Math.max(slide,f.p.distanceTo(g.p))})}
 }
 console.log(name,b.keys.length,'keys. Reprojection error in source pixels (656x480):');for(const k in e)if(e[k].length)console.log('  ',k,stat(e[k]))
 console.log('   body height',ymin.toFixed(2),'to',ymax.toFixed(2),'m, peak body speed',vmax.toFixed(1),'m/s, planted slide per step',slide.toFixed(4),'m')
 if(process.argv[2])for(const k of b.keys){const s=b.at(k[0]);console.log(k[0],[s.p.x,s.p.y,s.p.z,s.p.distanceTo(s.head)].map(x=>x.toFixed(2)).join(' '),'| R',s.feet[0].p.toArray().map(x=>x.toFixed(2)).join(' '),'| L',s.feet[1].p.toArray().map(x=>x.toFixed(2)).join(' '))}
}
