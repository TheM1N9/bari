// Rules that computer players rarely trigger, forced directly.
import assert from 'node:assert/strict'
const {Match,blank}=await import(process.cwd()+'/src/game.js'),{BOUT}=await import(process.cwd()+'/src/rules.js')
const go=(set,until)=>{const m=new Match();m.log=[];m.start({cpu:[null,null]});while(m.phase!=='fight')m.step();set?.(m);let k=0;while(m.phase==='fight'&&k++<120*200){until?.(m,k);m.step()}return m}
let m=go();assert.equal(m.w.ref.over.how,'both refused to fight');assert.deepEqual(m.score,[0,0]);console.log('standing still:',m.w.ref.over.how,'after',m.w.ref.over.clock.toFixed(1),'s, warnings',m.log.filter(e=>e.type==='warning').length)
m=go(null,m=>{m.w.ref.s[0].active=m.w.t});assert.equal(m.w.ref.over.how,'refused to fight');assert.equal(m.w.ref.over.winner,0);console.log('only one stands still: it loses after',m.w.ref.over.clock.toFixed(1),'s')
m=go(m=>{m.w.ref.s[1].bal=1;m.w.b[0].x=-.35;m.w.b[1].x=.35;m.w.b.forEach(b=>{b.z=0;b.gx=b.x;b.gz=0})},(m,k)=>{if(k%80===1)m.inputs[0].press.kick=true});assert.equal(m.w.ref.over.how,'beak on the ground');const y=m.w.now[1].head.y;console.log('no tapping when down:',m.w.ref.over.how,'head height',y.toFixed(3),'m, refused attacks on the downed bird',m.log.filter(e=>e.why==='rival is down').length);assert(y<.09)
m=go(null,(m,k)=>{m.w.ref.s.forEach(s=>s.active=m.w.t);m.w.ref.s[0].bal=70});assert.equal(m.w.ref.over.how,'more balance at time');console.log('time:',m.w.ref.over.how,m.w.ref.over.clock.toFixed(2),'s')
m=go(null,(m,k)=>{m.w.ref.s.forEach(s=>s.active=m.w.t);const[a,b]=m.w.b;if(m.w.ref.sudden&&m.z&&k%90===0)m.inputs[0].press.kick=true;if(m.w.ref.sudden&&!m.z){m.z=1;a.x=-.35;b.x=.35;[a,b].forEach(q=>{q.z=0;q.gx=q.x;q.gz=0});m.inputs[0].press.kick=true}});assert.equal(m.w.ref.over.how,'next hit after time');console.log('level at time:',m.w.ref.over.how,m.w.ref.over.clock.toFixed(2),'s')
m=go(m=>{m.w.ref.s[0].sta=3},(m,k)=>{if(k===1)m.inputs[0].press.jump=true;if(k===3)m.done=m.w.events.some(e=>e.type==='refused'&&e.why==='not enough stamina')&&!m.w.b[0].air;if(k===5)m.w.ref.finish(1,'x')});assert(m.done);console.log('leap with 3 stamina: refused')

// A block reduces balance loss, but the last point must still trigger a count.
{
 const match=new Match().start(),w=match.w,r=w.ref
 const [attacker,defender]=w.b
 defender.state='brace'
 r.s[1].bal=1
 const hit=r.land(attacker,'kick')
 assert(hit.blocked && hit.level==='down' && r.s[1].down)
 assert.equal(r.why(attacker,'peck'),'rival is down')
 assert.equal(r.land(attacker,'leap'),null)
 assert(r.rise(defender))
 assert.equal(r.land(attacker,'peck'),null)
 w.t+=BOUT.riseSafe
 assert(r.land(attacker,'peck'))
 console.log('Guard break, downed protection and rise protection passed')
}
