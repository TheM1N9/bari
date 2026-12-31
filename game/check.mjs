// Plays full matches between computer players and audits every one against the rulebook.
import {Match,reseed} from './src/game.js'
import {MOVES,BOUT} from './src/rules.js'
import {KINDS} from './src/roosters.js'
import assert from 'node:assert/strict'
const args=process.argv.slice(2).filter(a=>!a.startsWith('--')),n=+(args[0]||40),A=args[1]||'normal',B=args[2]||A,how={},moves={},hits={},wins=[0,0];let rounds=0,time=0,maxPush=0,gapMax=0,downs=0,early=[],bad=[]
// Preserve the original regression cases. Run with --alternate for a second seed set.
const alternate=process.argv.includes('--alternate')
const seedFor=g=>alternate?Math.floor(Math.abs(Math.sin(1+g*12.9898)*43758.5453)%1*4294967295):1000+g*7919
assert(Number.isInteger(n)&&n>0)
for(let g=0;g<n;g++){reseed(seedFor(g));const m=new Match();m.log=[];m.start({cpu:[A,B],birds:args[3]?[args[3],args[4]||args[3]]:[KINDS[g%8],KINDS[(g*3+1)%8]]});let last={},st=[100,100],k=0
 while(m.phase!=='done'&&k++<120*600){m.step();for(const s of m.w.now)if(![s.p.x,s.p.y,s.p.z,s.head.x,s.head.y,s.yaw].every(Number.isFinite))throw Error('NaN');for(const s of m.w.ref.s){assert(s.sta>=-1e-6&&s.sta<=BOUT.stamina);assert(s.bal>=0&&s.bal<=BOUT.balance);assert(s.bal>0||s.down||m.w.ref.daze,'Standing with zero balance')}}
 assert.equal(m.phase,'done','match '+g+' did not finish');wins[m.champion]++;assert(m.history.length<=3)
 for(const h of m.history){how[h.how]=(how[h.how]||0)+1;rounds++;time+=h.clock;assert(h.clock<=BOUT.time+30)}
 const started=[{},{}];let down=[false,false];for(const e of m.log){
  if(e.type==='start'){moves[e.move]=(moves[e.move]||0)+1;const p=started[e.by][e.move];if(p!==undefined&&e.t-p<MOVES[e.move].cooldown-1e-6&&e.t>p)bad.push('cooldown '+e.move);started[e.by][e.move]=e.t;if(MOVES[e.move].kind!=='defence'&&e.move!=='finish'&&down[1-e.by])bad.push('attack on downed '+e.move);if(down[e.by])bad.push('moved while down')}
  if(e.type==='hit'){assert(Number.isFinite(e.gap)&&e.gap<=.006,'Strike out of contact range');hits[e.move]=(hits[e.move]||0)+1;gapMax=Math.max(gapMax,e.gap);if(down[1-e.by])bad.push('hit downed');if(e.chain>BOUT.chain)bad.push('chain '+e.chain);if(e.level==='down'){down[1-e.by]=true;downs++}}
  if(e.type==='rise'){down[e.by]=false;if(e.after>BOUT.count)bad.push('late rise')}if(e.type==='win')down=[false,false]}
}
console.log(`${n} matches ${A} v ${B}: wins ${wins}, ${rounds} rounds, average ${(time/rounds).toFixed(1)} s, ${(downs/rounds).toFixed(1)} knockdowns a round`);console.log('round ended by',how)
console.table(Object.fromEntries(Object.keys(MOVES).map(k=>[k,{used:moves[k]||0,hits:hits[k]||0,rate:moves[k]&&hits[k]?+(hits[k]/moves[k]).toFixed(2):''}])))
console.log('widest gap on a counted hit',(gapMax*100).toFixed(2),'cm. Rule breaks:',bad.length,[...new Set(bad)]);assert.equal(bad.length,0)
