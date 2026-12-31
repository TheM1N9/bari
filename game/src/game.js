// The match: player control, computer opponent, rounds. Runs headless in Node and live in the page.
import {World,ST,D,HZ,sm,mix,halt,wrap} from './sim.js'
import {MOVES,BOUT} from './rules.js'
import * as M from './moves.js'
import {ROOSTERS,KINDS} from './roosters.js'
import {clamp} from './solve.js'
const {sin,cos,PI,hypot,abs,max,min,atan2}=Math
export const blank=()=>({mx:0,my:0,guard:false,press:{}}) // mx towards the rival is +1, my circles
const BUTTONS=['peck','wing','kick','jump','guard','super']
let seed=1;export const reseed=n=>{seed=n>>>0};const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
// ---------- control: buttons become moves, the referee decides ----------
export class Pilot{
 constructor(b){this.b=b;this.at={};this.told=''}
 feed(inp){const t=this.b.w.t;for(const k of BUTTONS)if(inp.press[k])this.at[k]=t;this.in=inp;this.b.in=inp}
 want(k,w=.16){return this.b.w.t-(this.at[k]??-9)<w}
 take(...k){k.forEach(x=>this.at[x]=-9)}
 try(move,gen,...keys){const why=this.b.w.ref.why(this.b,move);this.take(...keys);if(why){if(why!=='cooldown'||this.b.idle)this.b.w.events.push({t:this.b.w.t,i:this.b.i,type:'refused',why,move});return false}this.b.do(gen());return true}
 think(){
  const b=this.b,w=b.w,i=this.in;if(!i)return;const anyKey=BUTTONS.some(k=>this.at[k]===w.t)
  if(b.state==='down'){if(anyKey)b.mash++;return}
  if(b.state==='lock'){if(anyKey)b.push++;return}
  if(w.ref.daze){if(w.ref.daze.by===b.i&&!w.ref.daze.used&&(b.idle||b.state==='recover')&&!b.air&&w.t-w.ref.daze.t>.45&&['peck','wing','kick','jump','super'].some(k=>this.want(k,.3))){this.take(...BUTTONS);b.do(M.finish(b))}return}
  const s=w.ref.s[b.i],hitChain=b.state==='recover'&&s.chainT===b.lastHit&&w.t-s.chainT<.45&&s.chain<BOUT.chain,open=b.idle||hitChain||b.state==='brace'||(b.state==='recover'&&w.t-(b.recT||0)>.9)
  if(!open||b.air)return
  const d=b.dist(),g=i.guard,side=abs(i.my)>.5&&abs(i.my)>=abs(i.mx)
  if(this.want('super')||g&&this.want('wing')&&w.ref.fury[b.i]>=100){const m=w.sup[b.i];return this.try(m,()=>M.SUPERS[m](b),'super','wing')}
  if(this.want('jump')){if(g)return this.try('over',()=>M.fly(b),'jump');if(side)return this.try('dodge',()=>M.dodge(b,i.my>0?1:-1),'jump');if(i.mx<-.4)return this.try('back',()=>M.back(b),'jump');return this.try('leap',()=>M.leap(b),'jump')}
  if(this.want('kick')){if(g)return this.try('flurry',()=>M.flurry(b),'kick');if((d>MOVES.charge.movingFrom&&i.mx>.3)||d>MOVES.charge.autoFrom)return this.try('charge',()=>M.charge(b),'kick');b.foot=-(b.foot||-1);return this.try('kick',()=>M.kick(b,b.foot),'kick')}
  if(this.want('peck')){if(g)return this.lock();return this.try('peck',()=>M.peck(b),'peck')}
  if(this.want('wing')){b.side=-(b.side||-1);return this.try('wing',()=>M.wing(b,b.side),'wing')}
  if(g&&b.idle&&w.t-(this.at.guard??-9)>.07&&w.t-(this.at.guard??-9)<.3){if(i.mx>.4&&d>.35)return this.try('under',()=>M.under(b,.5),'guard');return this.try('brace',()=>M.brace(b),'guard')}
 }
 lock(){const b=this.b,w=b.w,f=b.foe,busy=f.air||f.state==='down'||f.state==='dodge'||w.ref.s[f.i].down||w.t<w.ref.s[f.i].safe;if(busy){this.take('peck');return false}if(w.ref.why(b,'lock'))return this.try('lock',()=>M.held(b),'peck')
  this.take('peck');w.ref.begin(b,'lock');w.ref.s[f.i].lock=w.t;const[p,r]=w.b;w.lock={t:w.t,h:atan2(-(r.z-p.z),r.x-p.x),r:b.dist()/2,c:[(p.x+r.x)/2,(p.z+r.z)/2]};b.push=f.push=0;b.do(M.lock(b));f.do(M.lock(f));w.events.push({t:w.t,i:b.i,type:'lock'});return true}
}
// Walking and circling, always facing the rival.
export const FACE=.80
export function*walk(b){let bob=b.i*2;b.acc=9;for(;;){const i=b.in||blank(),[a,c]=b.dir(),px=-c,pz=a,n=hypot(i.mx,i.my),k=n>1?1/n:1,tired=(b.w.ref.s[b.i].sta<15?.72:1)*b.w.ref.tr[b.i].speed
 let vx=(a*i.mx*(i.mx>0?1.15:.92)+px*i.my*.95)*k*tired,vz=(c*i.mx*(i.mx>0?1.15:.92)+pz*i.my*.95)*k*tired;let v=hypot(vx,vz)
 // Face to face means beak to beak. Closer than that, ease apart.
 const near=FACE-b.dist();if(near>-.10){let into=vx*a+vz*c,lim=near>0?-min(.75,near*4.5):-near*6;if(into>lim){vx-=a*(into-lim);vz-=c*(into-lim)}v=hypot(vx,vz)}
 if(v>.08){b.vmax=v;b.gx=b.x+vx*.6;b.gz=b.z+vz*.6;b.stepRate=1.15;b.still=false}else if(!b.still){b.still=true;b.vmax=.6;b.gx=b.x+b.vx*.08;b.gz=b.z+b.vz*.08}
 bob+=(4.4+2*v)/HZ;const s=sin(bob),close=sm(1.5,.9,b.dist());b.to({...ST.stalk,h:mix(.312,.300,close),hf:mix(.30,.345,close),hh:mix(.18,.105,close)+.032*s,pitch:mix(20,14,close)*D+.05*s,flare:mix(.35,.85,close),spread:0,elev:0});yield}}
// ---------- computer opponent: same buttons, same referee, human-like delay ----------
export const LEVELS={easy:{react:.42,pace:.62,guard:.22,mash:4.2,aim:.55},normal:{react:.29,pace:.36,guard:.45,mash:6,aim:.78},hard:{react:.20,pace:.20,guard:.68,mash:7.6,aim:.93}}
const blend=x=>{const[a,b]=x<.5?[LEVELS.easy,LEVELS.normal]:[LEVELS.normal,LEVELS.hard],u=x<.5?x*2:(x-.5)*2,o={};for(const k in a)o[k]=mix(a[k],b[k],u);o.react=max(.15,o.react);o.pace=max(.14,o.pace);o.guard=min(.82,o.guard);o.aim=min(.97,o.aim);return o}
export class Brain{
 // A level is a name, or a number from 0 (easy) to 1 (hard) and beyond.
 constructor(level='normal'){this.L=typeof level==='number'?blend(level):LEVELS[level];this.next=0;this.plan=blank();this.seen=[];this.mash=0;this.combo=0}
 read(b){
  const w=b.w,f=b.foe,L=this.L,r=w.ref,me=r.s[b.i],d=b.dist(),out=blank();this.seen.push({t:w.t,state:f.state,air:f.air,run:f.vmax>2.5&&f.state==='active'});while(this.seen.length>1&&this.seen[1].t<=w.t-L.react)this.seen.shift();const s=this.seen[0]
  if(b.state==='down'||b.state==='lock'){if(w.t>this.mash){this.mash=w.t+(.75+.5*R())/L.mash;out.press.peck=true}return out}
  if(r.daze){if(r.daze.by===b.i&&w.t-r.daze.t>1.0)out.press.kick=true;return out}
  if(w.t<this.next){out.mx=this.plan.mx;out.my=this.plan.my;out.guard=this.plan.guard;return out}
  const rad=hypot(b.x,b.z),[a,c]=b.dir(),outward=(b.x*a+b.z*c)/(rad||1),foeRad=hypot(f.x,f.z),p=this.plan=blank();this.next=w.t+L.pace*(.6+.8*R())
  const press=(k,g)=>{p.press={};out.press[k]=true;if(g){p.guard=true;out.press.guard=true}else p.guard=false}
  if(r.s[f.i].down){p.mx=d<1.15?-.7:0;p.my=R()<.5?.4:-.4;return{...p,press:{}}}
  // Defend against what was seen a reaction time ago.
  const threat=(s.state==='windup'||s.air||s.run)&&f.state!=='recover'&&d<1.35;if(threat&&R()<L.guard){const q=R();if(s.air&&d>.5&&q<.22&&!r.why(b,'under')){p.mx=1;p.guard=true;out.press.guard=true}else if((s.air||s.run)&&q<.62){p.my=R()<.5?1:-1;press('jump')}else if(d<.8&&q<.8){p.mx=-1;press('jump')}else{p.guard=true;out.press.guard=true;this.next=w.t+.4}Object.assign(out,{mx:p.mx,my:p.my,guard:p.guard});return out}
  // Near the line, circle back to the middle.
  if(rad>1.3&&outward<.35&&R()<.8){p.my=(b.x*-c+b.z*a)>0?-1:1;p.mx=.7;if(R()<.30)press('jump');Object.assign(out,p,{press:out.press});return out}
  if(r.fury[b.i]>=100&&b.idle&&d<1.45&&!f.air&&w.t>=me.safe&&w.t>=r.s[f.i].safe&&R()<(f.state==='recover'||f.state==='hit'?.75:.22)*L.aim){out.press.super=true;return out}
  if(me.sta<20){p.mx=d<1.2?-.6:0;p.my=R()<.5?.7:-.7}
  else{const q=R(),go=R()<L.aim,edge=foeRad>1.3
   if(b.state==='recover'&&me.chain<BOUT.chain&&d<.8)press(q<.5?'kick':q<.75?'wing':'peck')
   else if(d>1.25){p.mx=1;p.my=(R()-.5)*.8}
   else if(d>.92){if(!go){p.mx=q<.45?.8:0;p.my=q>.5?1:-1}else if(q<.30)press('jump');else if(q<.30+(edge?.35:.18)){p.mx=1;press('kick')}else if(q<.62&&me.sta>45)press('kick',true);else if(q<.72&&me.sta>40)press('jump',true);else p.mx=1}
   else if(d>.60){if(!go){p.mx=(q-.5);p.my=q<.5?1:-1}else if(q<.34)press('peck');else if(q<.68)press('kick');else if(q<.82)press('wing');else if(q<.90)press('peck',true);else{p.mx=-1;press('jump')}}
   else{if(q<.42)press('wing');else if(q<.62)press('kick');else if(q<.76)press('peck',true);else{p.mx=-1;press(q<.88?'jump':'peck')}}}
  Object.assign(out,{mx:p.mx,my:p.my,guard:p.guard});return out
 }
}
// ---------- match ----------
const MARK=.78,places=n=>{const h=[.0,.7,-.6][(n-1)%3];return[[-MARK*1.75*cos(h),MARK*1.75*sin(h),h],[MARK*1.75*cos(h),-MARK*1.75*sin(h),h+PI]]}
export const FILM=6.7 // seconds of introduction before the first round, when filmed
export class Match{
 constructor(){this.w=new World(places(1));this.w.sup=['whirl','hawk'];this.round=0;this.phase='idle';this.score=[0,0];this.brains=[null,null];this.inputs=[blank(),blank()];this.pilots=this.w.b.map(b=>new Pilot(b));this.lead();this.w.ref.paused=true}
 lead(){this.w.b.forEach(b=>{b.act=walk(b);b.to(ST.stalk)})}
 // birds: two rooster names. practice: no clock, no losing.
 start({cpu=[null,null],birds=['abrasu','dega'],practice=false,fury=[0,0],film=false}={}){this.film=film;this.birds=birds;this.practice=practice;const w=this.w;w.sup=birds.map(k=>ROOSTERS[k].super);w.ref.tr=birds.map(k=>({...ROOSTERS[k].trait}));w.ref.fury=[...fury];w.ref.free=practice;this.tally=[0,1].map(()=>({hits:0,best:0,supers:0,downs:0,loss:0}));this.brains=cpu.map(l=>l&&new Brain(l));this.score=[0,0];this.history=[];this.round=0;this.nextRound();return this}
 nextRound(){this.round++;const w=this.w;w.lock=null;w.place(places(this.round));w.ref.reset();w.ref.paused=true;w.ref.point=this.practice?[false,false]:this.score.map(n=>n===BOUT.wins-1);this.pilots=w.b.map(b=>new Pilot(b));this.lead();this.introT=this.film&&this.round===1?FILM:2.7;this.set('intro')}
 // Jump from the filmed introduction to the birds walking up.
 skip(){if(this.phase==='intro'&&this.age<this.introT-2.7)this.since=this.w.t-(this.introT-2.7)}
 set(p){this.phase=p;this.since=this.w.t}
 get age(){return this.w.t-this.since}
 get clock(){return this.phase==='fight'||this.phase==='over'?max(0,BOUT.time-((this.w.ref.over?.t??this.w.t)-this.w.ref.t0)):BOUT.time}
 get champion(){return this.score[0]>=BOUT.wins?0:this.score[1]>=BOUT.wins?1:-1}
 step(){
  const w=this.w,ph=this.phase;if(w.events.length>600)w.events.splice(0,300)
  // Practice never runs out of time, breath or ground.
  if(this.practice&&ph==='fight'){w.ref.t0=w.t;w.ref.s.forEach(s=>s.active=w.t);for(const b of w.b){const r=hypot(b.x,b.z);if(r>1.75&&!w.ref.over&&b.state!=='hit'){b.x*=1.75/r;b.z*=1.75/r}}}
  // Take turns going first, so neither side gains from being checked first.
  const order=w.k%2?[1,0]:[0,1];order.forEach(i=>{const b=w.b[i];let inp=blank()
   if(ph==='intro'){inp.mx=this.age>this.introT-2.7&&b.dist()>MARK*1.55?.62:0} // walk to the marks
   else if(ph==='fight')inp=this.brains[i]?this.brains[i].read(b):this.inputs[i]
   this.pilots[i].feed(inp);if(ph==='fight')this.pilots[i].think();if(!this.brains[i])this.inputs[i].press={}})
  for(const i of order){const b=w.b[i],before=b.state;if(b.act.next().done){b.clear();b.idle=true;b.act=walk(b)}if(b.state==='recover'&&before!=='recover')b.recT=w.t}
  w.step()
  for(const e of w.ref.log.splice(0)){this.onlog?.(e);this.log?.push(e);if(e.type==='hit'){w.b[e.by].lastHit=e.t;const T=this.tally?.[e.by];if(T){T.hits++;T.loss+=e.loss;T.best=max(T.best,e.chain);if(e.level==='down'||e.level==='dazed')T.downs++}}if(e.type==='start'&&MOVES[e.move].fury&&this.tally)this.tally[e.by].supers++}
  if(ph==='intro'&&this.age>this.introT){w.ref.reset();w.ref.paused=false;this.set('fight')}
  if(ph==='fight'&&w.ref.over){if(w.ref.over.winner>=0)this.score[w.ref.over.winner]++;else this.round--;this.history.push(w.ref.over);w.ref.paused=true;this.set('over');this.told=false}
  if(ph==='over'&&!this.told&&this.age>(w.ref.over.how==='final blow'?1.5:.75)){this.told=true;if(w.ref.over.winner<0)return;const i=w.ref.over.winner,W=w.b[i],X=w.b[1-i];if(!X.air)X.do(w.ref.s[1-i].down?M.lie(X):M.leave(X,atan2(-X.z,X.x)+.4));else this.told=false;if(this.told)W.do(M.victory(W,null))}
  if(ph==='over'&&this.age>(this.champion<0?5.2:w.ref.over.how==='final blow'?7.6:7)){if(this.champion<0)this.nextRound();else this.set('done')}
 }
}
