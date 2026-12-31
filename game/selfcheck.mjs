// Sample vertices on each bird against its own trunk, neck, skull and opposite leg,
// over full matches plus the crow, display, shake and knockdown poses. Feather roots are skipped, they belong in the skin.
import assert from 'node:assert/strict'
import * as T from 'three'
import {Match,reseed,walk} from './src/game.js'
import * as M from './src/moves.js'
import {crow,display,shake} from './src/sim.js'
import {bird} from './src/bird.js'
const N=+(process.argv[2]||3),list=process.argv.includes('list'),scene=new T.Scene(),rigs=[bird(scene,'abrasu',0),bird(scene,'dega',1)],v=new T.Vector3(),l=new T.Vector3(),inv=new T.Matrix4(),c=new T.Vector3(),LIM=.006
assert(Number.isInteger(N)&&N>0)
const P=[[-.205,.040,.012,.012],[-.155,.034,.044,.040],[-.085,.018,.072,.060],[-.01,.004,.088,.074],[.06,0,.089,.076],[.115,.014,.070,.062],[.158,.040,.038,.036]]
const trunk=p=>{if(p.x<=P[0][0]||p.x>=P[6][0])return 0;let j=0;while(p.x>P[j+1][0])j++;const a=P[j],b=P[j+1],u=(p.x-a[0])/(b[0]-a[0]),m=k=>a[k]+(b[k]-a[k])*u,q=Math.hypot((p.y-m(1))/m(2),p.z/m(3));return q>=1?0:(1-q)*Math.min(m(2),m(3))}
const st={};let frames=0;const rec=(k,d,f)=>{const s=st[k]||={n:0,bad:0,frames:new Set,worst:0,at:''};if(!Number.isFinite(d))throw Error('Invalid depth '+k+' '+f);s.n++;if(d>LIM){s.bad++;s.frames.add(f);if(d>s.worst){s.worst=d;s.at=f}}}
function test(s,tag){rigs.forEach((r,i)=>{if(!s[i])return;r.pose(s[i],s[1-i].head)});scene.updateMatrixWorld(true);frames++
 rigs.forEach((r,i)=>{const f=tag+(i?' red':' pale'),S=r.solids,Q=r.parts;inv.copy(S.body.matrixWorld).invert();const nk=S.necks.map(b=>[b.o.getWorldPosition(new T.Vector3()),b.r]),sk=S.head.localToWorld(new T.Vector3(.004,0,0))
  const run=(name,meshes,{t=.45,trunkOk,neckOk,headOk,step=5}={})=>{for(const m of meshes){const g=m.geometry,uv=g.attributes.uv,n=g.attributes.position.count,F=!!g.attributes.fx;for(let q=0;q<n;q+=F?3:step){let j=q;if(F){j=q+1;if(uv.getY(j)<t)continue}m.getVertexPosition(j,v).applyMatrix4(m.matrixWorld)
   if(!trunkOk)rec(name+' in trunk',trunk(l.copy(v).applyMatrix4(inv)),f);if(!neckOk){let d=0;for(const[p,rad]of nk)d=Math.max(d,rad*.92-v.distanceTo(p));rec(name+' in neck',d,f)}if(!headOk)rec(name+' in skull',.024-v.distanceTo(sk),f)}}}
  run('neck feathers',Q.neck);run('wing',Q.wing);run('tail',Q.tail);run('body feathers',Q.body,{trunkOk:true});run('thigh feathers',Q.thighFeathers,{trunkOk:true})
  run('skull',S.probe.head,{neckOk:true,headOk:true});run('foot',S.probe.foot);run('shank',S.probe.shank,{step:9})
  // Legs against each other: shank and foot centre lines.
  const seg=Q.legs.map(k=>[k.tar.localToWorld(new T.Vector3()),k.tar.localToWorld(new T.Vector3(0,.136,0))]);let d=9;for(let a=0;a<=8;a++)for(let b=0;b<=8;b++)d=Math.min(d,seg[0][0].clone().lerp(seg[0][1],a/8).distanceTo(seg[1][0].clone().lerp(seg[1][1],b/8)));rec('shank in other shank',.020-d,f)
  const toes=Q.legs.map(k=>[0,.03,.06].map(x=>k.foot.localToWorld(new T.Vector3(x,.004,0))));let e=9;for(const a of toes[0])for(const b of toes[1])e=Math.min(e,a.distanceTo(b));rec('foot on other foot',.022-e,f)
 })}
for(let g=0;g<N;g++){reseed(900+g*31);const m=new Match();m.start({cpu:['normal','hard']});let k=0;while(m.phase!=='done'&&k++<120*400){m.step();if(k%12===0)test(m.w.now,`m${g} ${m.w.t.toFixed(2)} ${m.w.b.map(b=>b.state+(b.air?'^':'')).join('/')}`)}
 assert.equal(m.phase,'done','Incomplete match '+g)
}
for(const[n,G]of[['crow',crow],['display',b=>display(b,5)],['shake',shake],['down',b=>M.react(b,{level:'down',push:.2},'leap')],['lie',M.lie]]){const m=new Match(),w=m.w;m.lead();w.ref.paused=true;for(let i=0;i<40;i++){w.b.forEach(b=>b.act.next());w.step()}w.b.forEach(b=>{b.do(G(b));b.mash=0});for(let i=0;i<330;i++){w.b.forEach(b=>{if(b.act.next().done){b.clear();b.act=walk(b)}});w.step();if(i%8===0)test(w.now,`${n} ${(i/120).toFixed(2)}`)}}
console.log(frames,'poses of both birds. A frame counts when anything is more than',LIM*1000,'mm deep.');const rows=Object.entries(st).filter(([,s])=>s.bad).sort((a,b)=>b[1].frames.size-a[1].frames.size)
for(const[k,s]of rows)console.log(k.padEnd(26),s.frames.size+'/'+(2*frames)+' poses ('+(s.frames.size/frames/2*100).toFixed(2)+'%),',(s.bad/s.n*100).toFixed(2).padStart(6)+'% of points, deepest',(s.worst*100).toFixed(1)+' cm',list?'at '+s.at:'')
export{st,frames}
if(process.argv.includes('assert')){const over=rows.filter(([,s])=>s.worst>.035||s.bad/s.n>.001||s.frames.size/frames/2>.02);if(over.length){console.log('FAILED',over.map(o=>o[0]).join(', '));process.exit(1)}}
