// The first lesson. Each step says what to do, sets up the rival, and passes when the thing really happened.
import {MOVES} from './rules.js'
const hit=(...m)=>(e)=>e.type==='hit'&&e.by===0&&m.includes(e.move)
// k: control names the page turns into keys, pad buttons or touch buttons.
export const LESSONS=[
 {t:'Walk up to your rival',say:'Get close, beak to beak.',k:['move'],tick:c=>c.dist<.95},
 {t:'Circle around',say:'Move up or down the screen to go round your rival.',k:['round'],tick:(c,dt)=>(c.n+=Math.abs(c.me.in?.my||0)>.4?dt:0)>.9},
 {t:'Peck twice',say:'Fast and cheap. Use it to start something.',k:['peck'],need:2,on:hit('peck')},
 {t:'Kick',say:'Slower, but it hurts more and pushes.',k:['kick'],on:hit('kick')},
 {t:'Slap with a wing',say:'Hits in close.',k:['wing'],on:hit('wing')},
 {t:'Land three hits in a row',say:'Press the next attack just as the last one lands. Try peck, kick, wing.',k:['peck','kick','wing'],on:e=>e.type==='hit'&&e.by===0&&e.chain>=3},
 {t:'Leaping kick',say:'Step back a little, then jump in. Your biggest normal hit.',k:['jump'],on:hit('leap')},
 {t:'Guard a hit',say:'Your rival will attack now. Hold guard as the hit comes. A guarded hit costs 60% less.',k:['guard'],foe:'kick',on:e=>e.type==='hit'&&e.by===1&&e.blocked},
 {t:'Side-step or hop back',say:'Hold a direction and jump. Up or down side-steps, away hops back.',k:['dodge'],foe:'leap',on:e=>e.type==='start'&&e.by===0&&(e.move==='dodge'||e.move==='back')},
 {t:'Lock necks and throw',say:'Get close, hold guard and peck. Then tap any attack fast.',k:['lock'],on:hit('throw')},
 {t:'Use your super move',say:'The gold bar is your fury. It fills as you fight. It is full now.',k:['super'],set:c=>{c.ref.fury[0]=100},tick:c=>{if(c.ref.fury[0]<100&&c.me.idle&&!c.done)c.ref.fury[0]=100;return false},on:e=>e.type==='hit'&&e.by===0&&!!MOVES[e.move].fury},
 {t:'Get back up',say:'When you are knocked down, tap any attack before the count ends.',k:['tap'],foe:'kick',set:c=>{c.ref.s[0].bal=1},tick:c=>{if(!c.ref.s[0].down&&!c.done)c.ref.s[0].bal=Math.min(c.ref.s[0].bal,1);return false},on:e=>e.type==='rise'&&e.by===0},
 {t:'Finish the match',say:'Knock your rival down now. It will stay on its feet, dazed. Press any attack for the final blow.',k:['any'],set:c=>{c.ref.point=[true,false];c.ref.s[1].downs=2;c.ref.s[1].bal=8},tick:c=>{if(!c.ref.daze&&!c.ref.over){c.ref.s[1].bal=Math.min(c.ref.s[1].bal,8);c.ref.s[1].downs=2}return false},on:e=>e.type==='win'},
]
export class Lesson{
 constructor(match,ui){this.m=match;this.ui=ui;this.i=-1;this.wait=0;this.next()}
 get step(){return LESSONS[this.i]}
 ctx(){const w=this.m.w;return Object.assign(this.c,{w,ref:w.ref,me:w.b[0],foe:w.b[1],dist:w.b[0].dist(),done:this.done})}
 next(){this.i++;this.done=false;this.count=0;this.c={n:0};this.at=0;if(this.i>=LESSONS.length)return this.ui.end();const r=this.m.w.ref;r.s.forEach(s=>{if(!s.down)s.bal=100;s.sta=100});if(this.i>0)this.step.set?.(this.ctx());this.ui.show(this.step,this.i,LESSONS.length)}
 skip(){if(this.m.w.ref.over||this.i===LESSONS.length-1)return this.ui.end();this.next()}
 event(e){if(this.done||!this.step)return;if(this.step.on?.(e)&&++this.count>=(this.step.need||1))this.pass()}
 pass(){this.done=true;this.wait=this.i===LESSONS.length-1?6.2:1.15;this.ui.good()}
 tick(dt){const m=this.m;if(m.phase!=='fight'&&!m.w.ref.over||!this.step)return
  const c=this.ctx(),r=c.ref,o=m.inputs[1];if(this.done){o.mx=o.my=0;o.guard=false;this.wait-=dt;if(this.wait<=0)this.next();return}
  // The dummy breathes back to full, and stands up by itself.
  r.s.forEach((s,i)=>{s.sta=Math.max(s.sta,60);if(!s.down&&i===1&&!this.step.set)s.bal=Math.min(100,s.bal+dt*30);if(!s.down&&i===0&&!this.step.set)s.bal=Math.max(s.bal,40)});if(r.s[1].down&&m.w.t-r.s[1].downAt>1.2)c.foe.mash=99
  o.mx=o.my=0;o.guard=false;if(this.step.foe){this.at-=dt;const d=c.dist,near=this.step.foe==='leap'?1.15:.92;if(d>near+.06)o.mx=.7;else if(this.at<=0&&c.foe.idle&&!r.s[0].down){this.at=2.1;o.press[this.step.foe==='leap'?'jump':'kick']=true}}
  if(this.step.tick?.(c,dt))this.pass()}
}
