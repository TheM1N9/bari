// Measures how far away each attack still connects with a standing rival.
import assert from 'node:assert/strict'
import {Match,FACE} from './src/game.js'
import {MOVES} from './src/rules.js'
import * as M from './src/moves.js'
const G={peck:M.peck,wing:b=>M.wing(b,1),kick:b=>M.kick(b,1),leap:M.leap,flurry:M.flurry,charge:M.charge};export const reach={}
for(const k in G){const ok=[],times=[],miss=[];for(const d of [FACE,...Array.from({length:42},(_,i)=>.34+i*.04)]){const m=new Match(),w=m.w;w.place([[-d/2,0,0],[d/2,0,Math.PI]]);m.lead();w.ref.reset();w.ref.paused=false;const[a]=w.b;for(let i=0;i<30;i++){w.b.forEach(b=>b.act.next());w.step()}const d0=a.dist(),t0=w.t;a.do(G[k](a));let hit=0,first=0;for(let i=0;i<150;i++){w.b.forEach(b=>{if(b.act.next().done){b.clear();b.idle=true;b.act={next(){return{}}}}});w.step();for(const e of w.ref.log.splice(0))if(e.type==='hit'){hit++;first||=e.t-t0}}if(d===FACE)assert(hit,k+" missed from the face-off distance");if(hit){ok.push(+d0.toFixed(2));times.push(first)}else miss.push(d0)}
 reach[k]=[Math.min(...ok),Math.max(...ok),Math.min(...times),Math.max(...times)];assert.equal(reach[k][1],MOVES[k].reach,k+" reach differs from the rulebook");console.log(k.padEnd(7),'connects',reach[k][0].toFixed(2),'to',reach[k][1].toFixed(2),'m, first contact',reach[k][2].toFixed(2),'to',reach[k][3].toFixed(2),'s, missed starts inside that range:',miss.filter(d=>d>reach[k][0]&&d<reach[k][1]).map(d=>d.toFixed(2)).join(' ')||'none')}
