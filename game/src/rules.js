// The rulebook. The simulation, the on-screen scores and the rules panel all read this file.
// Times in seconds. Reach is the furthest distance, in metres between body centres, at which a standing rival was hit in reach.mjs. Fictional game rules, not the real practice.
export const BOUT={ring:2.02,best:3,wins:2,time:60,balance:100,stamina:100,balanceRegen:2.5,balanceWait:2,staminaRegen:10,staminaWait:.6,count:8,idle:10,warnings:3,riseBalance:50,riseSafe:.9,maxDowns:3,chain:4,chainGap:1,chainFall:.85,chainBreak:.8,counter:1.25,clash:.5,brace:.4}
const m=(name,kind,o)=>({name,kind,...o})
export const MOVES={
 peck:m('Peck','attack',{reach:1.02,windup:.09,active:.16,recovery:.16,cooldown:.42,cost:4,balance:5,push:0.03,does:'A quick beak jab at the neck.',answer:'Hop back or peck first'}),
 wing:m('Wing slap','attack',{reach:.98,windup:.16,active:.20,recovery:.24,cooldown:.8,cost:6,balance:8,push:0.1,does:'Turns side-on and swings one wing.',answer:'Hop back'}),
 kick:m('Ground kick','attack',{reach:.98,windup:.12,active:.18,recovery:.26,cooldown:.7,cost:8,balance:12,push:0.13,does:'One foot to the chest from a standing start.',answer:'Brace'}),
 leap:m('Leaping kick','attack',{reach:1.34,windup:.13,active:.20,recovery:.34,cooldown:1.1,cost:18,balance:30,push:0.3,does:'Springs up and drives both feet into the chest.',answer:'Side-step or duck under'}),
 flurry:m('Air flurry','attack',{reach:1.66,windup:.13,active:.42,recovery:.36,cooldown:4,cost:26,balance:10,push:0.05,hits:3,does:'Three alternating kicks in one jump. Balance loss is per kick.',answer:'Brace, or meet it in the air'}),
 charge:m('Shoulder charge','attack',{movingFrom:.95,autoFrom:1.05,reach:1.98,windup:.15,active:.55,recovery:.34,cooldown:2.5,cost:16,balance:22,push:0.38,does:'Runs in low and rams with the chest.',answer:'Fly over or side-step'}),
 lock:m('Neck lock','hold',{reach:.88,range:[0,.88],windup:0,active:4,recovery:.2,cooldown:5,cost:5,drain:5,balance:0,push:0,does:'Chest to chest, necks crossed. Lasts at most 4 seconds.',answer:'Win the push'}),
 throw:m('Throw','attack',{windup:.08,active:.22,recovery:.25,cooldown:2,cost:6,balance:20,push:0.24,needs:'lock',does:'Heaves the rival off. Only from a neck lock.',answer:'Win the push'}),
 brace:m('Brace','defence',{windup:.06,active:.9,recovery:.12,cooldown:1.2,cost:4,balance:0,push:0,does:'Plants the feet. Hits cost 60% less balance and push.',answer:'Wait it out. It ends after 0.9 s'}),
 dodge:m('Side-step','defence',{windup:0,active:.30,recovery:.12,cooldown:1,cost:6,balance:0,push:0,does:'Slips to the side of a straight attack.',answer:'Feint first'}),
 back:m('Hop back','defence',{windup:0,active:.24,recovery:.10,cooldown:.7,cost:4,balance:0,push:0,does:'Leaves peck, wing and kick range.',answer:'Leaping kick'}),
 under:m('Duck under','defence',{windup:0,active:.48,recovery:.30,cooldown:1.5,cost:8,balance:0,push:0,does:'Runs beneath a leaping rival and turns behind it.',answer:'Stay on the ground'}),
 over:m('Fly over','defence',{windup:.13,active:.60,recovery:.30,cooldown:2.5,cost:16,balance:0,push:0,does:'Leaps clean over the rival. No strike.',answer:'Turn early'}),
}
// Only the regional context is sourced. All numerical limits are game design.
export const SRC={
 bigtv:['BIG TV Telugu','https://www.bigtvlive.com/lifestyle/from-training-to-feeding-how-fighting-roosters-are-prepared-under-new-rules.html'],
 cale:['Caleidoscope','https://caleidoscope.in/art-culture/cock-fighting-in-tamilnadu'],
 siam:['Siam Fight Mag','https://www.siamfightmag.com/en/muay-thai-and-cockfighting/'],
 tv9:['TV9 Telugu','https://tv9telugu.com/andhra-pradesh/nemali-punju-won-one-crore-kodi-pandem-bet-in-tadepalligudem-watch-video-1447534.html'],
}
export const RULES=[
 {name:'No blades',text:'A report from Tadepalligudem calls the bladeless form డింకీ పందెం (dinki pandem). BARI uses bare legs throughout.',basis:'local',src:['tv9']},
 {name:'Even match',text:'Telugu reporting describes matching birds by weight. In BARI both players also have the same strength and moves.',basis:'report',src:['bigtv']},
 {name:'Best of three',text:`One Telugu report describes three rounds. In this game, win ${BOUT.wins} rounds to take the match.`,basis:'report',src:['bigtv']},
 {name:'Round length',text:`Each round lasts ${BOUT.time} seconds of match time. The clock slows during dramatic moments.`,basis:'game'},
 {name:'Ring-out',text:`A Tamil Nadu account describes a boundary loss. In BARI you lose when your body and both grounded feet are outside the lime circle, ${BOUT.ring} m from the centre.`,basis:'tamil',src:['cale']},
 {name:'Knockdown',text:`At zero balance the count starts. Tap attacks to rise within ${BOUT.count} seconds or lose the round. The beak touching the ground signals that time has run out.`,basis:'game'},
 {name:'Inactivity',text:`A Thai account describes a loss for inactivity. In BARI, start an attack or neck lock every ${BOUT.idle} seconds to avoid a warning. After ${BOUT.warnings} warnings you lose. If both reach the limit together, replay the round.`,basis:'thai',src:['siam']},
 {name:'No hitting a downed bird',text:`Attacks are refused until the rival is standing. A bird that gets up is protected for ${BOUT.riseSafe} seconds.`,basis:'game'},
 {name:'Third knockdown loses',text:`A bird rises with ${BOUT.riseBalance} balance. Going down a third time in one round loses it.`,basis:'game'},
 {name:'Time runs out',text:'More balance wins. With less than half a point between the birds, the next hit wins.',basis:'game'},
 {name:'Balance',text:`Starts at ${BOUT.balance}. Refills ${BOUT.balanceRegen} a second after ${BOUT.balanceWait} s without being hit. The less a bird has, the further hits push it.`,basis:'game'},
 {name:'Stamina',text:`Starts at ${BOUT.stamina}. Every move costs some and is refused without enough. Refills ${BOUT.staminaRegen} a second after ${BOUT.staminaWait} s without a move.`,basis:'game'},
 {name:'Combos',text:`Each hit in a row does ${Math.round((1-BOUT.chainFall)*100)}% less than the last. After ${BOUT.chain} in a row the attacker must break off for ${BOUT.chainBreak} s.`,basis:'game'},
 {name:'Counter and clash',text:`Hitting a rival still recovering from its own move does ${Math.round((BOUT.counter-1)*100)}% more. If both are in the air, a kick does half.`,basis:'game'},
]
export class Referee{
 constructor(w){this.w=w;this.log=[];this.score=[0,0];this.results=[];this.reset()}
 reset(){this.t0=this.w.t;this.s=[0,1].map(()=>({bal:BOUT.balance,sta:BOUT.stamina,down:false,downAt:0,downs:0,hurt:-9,spent:-9,last:{},chain:0,chainT:-9,hold:-9,lock:null,safe:-9,warn:0,active:this.w.t}));this.over=null;this.sudden=false}
 dist(b){return Math.hypot(b.x-b.foe.x,b.z-b.foe.z)}
 why(b,move){ // the reason a move is not allowed right now, or null
  const M=MOVES[move],s=this.s[b.i],f=this.s[1-b.i],t=this.w.t,d=this.dist(b),e=1e-6
  if(this.over)return'round is over';if(s.down)return'is down';if(f.down&&M.kind!=='defence')return'rival is down'
  if(s.sta<M.cost-e)return'not enough stamina';if(t-(s.last[move]??-99)<M.cooldown-e)return'cooldown'
  if(M.kind==='hold'&&d>M.range[1]+e)return'too far away'
  if(M.needs&&s.lock===null)return'needs a '+MOVES[M.needs].name.toLowerCase();if(M.kind==='attack'&&t<s.hold-e)return'must break off'
  return null
 }
 begin(b,move){
  const M=MOVES[move],why=this.why(b,move),d=this.dist(b),s=this.s[b.i];this.log.push({t:this.w.t,by:b.i,move,type:why?'refused':'start',why,dist:d})
  if(why)return false;s.sta-=MOVES[move].cost;s.spent=this.w.t;s.last[move]=this.w.t;if(M.kind!=='defence')s.active=this.w.t;if(move==='lock')s.lock=this.w.t;return true
 }
 unlock(){for(const s of this.s)s.lock=null}
 land(b,move,gap=0){ // returns {level, push, blocked}
  const M=MOVES[move],s=this.s[b.i],f=this.s[1-b.i],t=this.w.t,foe=b.foe;if(this.over||f.down||t<f.safe)return null
  {const c=t-s.chainT<BOUT.chainGap?s.chain+1:1;if(c>BOUT.chain)return null;s.chain=c}s.chainT=t;f.chain=0;if(s.chain>=BOUT.chain)s.hold=t+BOUT.chainBreak
  const blocked=foe.state==='brace',counter=!blocked&&foe.state==='recover',k=BOUT.chainFall**(s.chain-1)*(blocked?BOUT.brace:1)*(counter?BOUT.counter:1)*(b.air&&foe.air?BOUT.clash:1),loss=M.balance*k,push=M.push*(blocked?BOUT.brace:1)*(1+.6*(1-f.bal/BOUT.balance))
  f.bal=Math.max(0,f.bal-loss);f.hurt=t;  let level=f.bal<=0?'down':blocked?'blocked':{peck:'flick',wing:'rock',kick:'rock',flurry:'rock'}[move]||'stagger'
  if(level==='down'){f.down=true;f.downAt=t;f.downs++;}
  this.log.push({t,by:b.i,move,type:'hit',loss,push,blocked,counter,level,gap,chain:s.chain});if(this.sudden)this.finish(b.i,'next hit after time');if(f.down&&f.downs>=BOUT.maxDowns)this.finish(b.i,'third knockdown');return{level,push,blocked,counter,loss}
 }
 miss(b,move){this.log.push({t:this.w.t,by:b.i,move,type:'miss'})}
 rise(b){const s=this.s[b.i];if(!s.down||this.over)return false;s.down=false;s.bal=BOUT.riseBalance;s.hurt=this.w.t;s.safe=this.w.t+BOUT.riseSafe;s.active=this.w.t;this.log.push({t:this.w.t,by:b.i,type:'rise',after:this.w.t-s.downAt});return true}
 finish(i,how){if(this.over)return;this.over={winner:i,how,t:this.w.t,clock:this.w.t-this.t0};if(i>=0)this.score[i]++;this.results.push(this.over);this.log.push({t:this.w.t,by:i,type:'win',how})}
 tick(dt){
  const t=this.w.t;if(this.paused)return;this.w.b.forEach((b,i)=>{const s=this.s[i];if(s.lock!==null){s.sta=Math.max(0,s.sta-MOVES.lock.drain*dt);s.spent=t;if(t-s.lock>MOVES.lock.active+.01)this.log.push({t,by:i,move:'lock',type:'refused',why:'held too long'})}
   else if(t-s.spent>BOUT.staminaWait)s.sta=Math.min(BOUT.stamina,s.sta+BOUT.staminaRegen*dt)
   if(!s.down&&t-s.hurt>BOUT.balanceWait)s.bal=Math.min(BOUT.balance,s.bal+BOUT.balanceRegen*dt)
   if(this.over)return
   if(s.down&&t-s.downAt>=BOUT.count)this.finish(1-i,'beak on the ground')
   if(!s.down&&!this.s[1-i].down&&t-s.active>BOUT.idle){s.active=t;s.warn++;this.log.push({t,by:i,type:'warning',n:s.warn});}
   if(!b.air&&Math.hypot(b.x,b.z)>BOUT.ring&&b.feet.every(f=>f.p.y<.03&&Math.hypot(f.p.x,f.p.z)>BOUT.ring))this.finish(1-i,'over the line')})
  if(!this.over){const q=this.s.map(s=>s.warn>=BOUT.warnings);if(q[0]&&q[1])this.finish(-1,'both refused to fight');else if(q[0]||q[1])this.finish(q[0]?1:0,'refused to fight')}
  if(!this.over&&!this.sudden&&t-this.t0>=BOUT.time){const[a,b]=this.s;if(Math.abs(a.bal-b.bal)<.5)this.sudden=true;else this.finish(a.bal>b.bal?0:1,'more balance at time')}
 }
}
