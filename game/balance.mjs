// Every rooster fights every other from both sides. node balance.mjs <matches per pairing and side> [worker of workers]
import {Match,reseed} from './src/game.js'
import {KINDS,ROOSTERS} from './src/roosters.js'
import {fork} from 'node:child_process';import {fileURLToPath} from 'node:url'
const n=+(process.argv[2]||12),W=8
if(process.send){const me=+process.argv[3],out=[];let q=0;for(const a of KINDS)for(const b of KINDS){if(a===b)continue;if(q++%W!==me)continue;for(let g=0;g<n;g++){reseed(Math.floor(Math.abs(Math.sin(q*91.7+g*12.9898)*43758.5453)%1*4294967295));const m=new Match();m.start({cpu:['normal','normal'],birds:[a,b]});let k=0;while(m.phase!=='done'&&k++<72000)m.step();out.push([a,b,m.champion,m.tally.map(t=>t.supers),m.history.map(h=>h.how)])}}process.send(out,()=>process.exit())}
else{const all=(await Promise.all(Array.from({length:W},(_,i)=>new Promise(r=>fork(fileURLToPath(import.meta.url),[n,i]).on('message',r))))).flat(),w={},p={},how={};let sup=0,rounds=0,left=0;for(const[a,b,c,s,h]of all){p[a]=(p[a]||0)+1;p[b]=(p[b]||0)+1;const x=c?b:a;w[x]=(w[x]||0)+1;sup+=s[0]+s[1];rounds+=h.length;if(!c)left++;h.forEach(k=>how[k]=(how[k]||0)+1)}
 const se=50/Math.sqrt(p[KINDS[0]]);console.log(`${all.length} matches, ${(sup/rounds).toFixed(2)} supers a round, left side wins ${(left/all.length*100).toFixed(1)}%. Error about ±${se.toFixed(1)} points`);for(const k of KINDS)console.log(k.padEnd(8),(w[k]/p[k]*100).toFixed(1).padStart(5)+'%',ROOSTERS[k].super,JSON.stringify(ROOSTERS[k].trait));console.log(how)}
