// Measures how far away each attack still connects with a standing rival.
import {Match} from './src/game.js'
import {MOVES} from './src/rules.js'
import * as M from './src/moves.js'
const G={peck:M.peck,wing:b=>M.wing(b,1),kick:b=>M.kick(b,1),leap:M.leap,flurry:M.flurry,charge:M.charge};export const reach={}
for(const k in G){const ok=[],times=[];for(let d=.34;d<=2;d+=.04){const m=new Match(),w=m.w;w.place([[-d/2,0,0],[d/2,0,Math.PI]]);m.lead();w.ref.reset();w.ref.paused=false;const[a]=w.b;for(let i=0;i<30;i++){w.b.forEach(b=>b.act.next());w.step()}const d0=a.dist(),t0=w.t;a.do(G[k](a));let hit=0,first=0;for(let i=0;i<150;i++){w.b.forEach(b=>{if(b.act.next().done){b.clear();b.idle=true;b.act={next(){return{}}}}});w.step();for(const e of w.ref.log.splice(0))if(e.type==='hit'){hit++;first||=e.t-t0}}if(hit){ok.push(+d0.toFixed(2));times.push(first)}}
 reach[k]=[Math.min(...ok),Math.max(...ok),Math.min(...times),Math.max(...times)];console.log(k.padEnd(7),'connects',reach[k][0].toFixed(2),'to',reach[k][1].toFixed(2),'m, first contact',reach[k][2].toFixed(2),'to',reach[k][3].toFixed(2),'s, solid across range:',ok.length===Math.round((reach[k][1]-reach[k][0])/.04)+1)}
