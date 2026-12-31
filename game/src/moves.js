// Strikes, defences and reactions. A strike lands only when the striking part reaches the rival's body.
import {ST,D,F,S,TOE,sm,mix,wait,halt,shake,crow,display,wrap} from './sim.js'
import {MOVES,BOUT} from './rules.js'
import {V,clamp} from './solve.js'
const {sin,cos,PI,sqrt,min,max,hypot,atan2,abs}=Math
const G=9.81*.86,fwd=b=>{const[a,c]=F(b.yaw),p=b.A.pitch;return V(a*cos(p),sin(p),c*cos(p))},ctr=b=>V(b.x,b.y,b.z)
const seg=(p,a,b)=>{const d=b.clone().sub(a),k=clamp(p.clone().sub(a).dot(d)/d.lengthSq());return p.distanceTo(a.addScaledVector(d,k))}
// Distance from a point to the bird's skin: trunk, neck and head as rounded capsules.
export const skin=(b,p)=>{const f=fwd(b),c=ctr(b);return min(seg(p,c.clone().addScaledVector(f,-.10),c.clone().addScaledVector(f,.11))-.088,seg(p,c.clone().addScaledVector(f,.12).add(V(0,.03,0)),b.headP.clone())-.040,p.distanceTo(b.headP)-.036)}
export const chest=b=>ctr(b).addScaledVector(fwd(b),.115).add(V(0,-.005,0))
const toward=(b,p)=>{const d=p.clone().sub(b.headP).normalize();return b.headP.clone().addScaledVector(d,.080)}
const toe=(b,f)=>{const[a,c]=b.dir();return f.p.clone().add(V(a*.045,.012,c*.045))}
const wingPts=(b,s)=>{const[a,c]=F(b.yaw),[d,e]=S(b.yaw),w=b.A.we;return[.20,.28,.36,.42].map(r=>V(b.x+a*.05+d*s*r*cos(w),b.y+.05+r*sin(w)*.8,b.z+c*.05+e*s*r*cos(w)))}
const at=(b,k)=>{const[a,c]=b.dir();return[b.foe.x-a*k,b.foe.z-c*k]}
const JUMP=2.9,POWER={peck:.34,wing:.5,kick:.66,flurry:.6,leap:1,charge:.95,throw:.7}
// Resolve one contact.
function land(b,move,p,gap){
 const r=b.w.ref.land(b,move,gap);if(!r)return null
 const f=b.foe;b.w.events.push({t:b.w.t,i:f.i,by:b.i,type:'hit',move,x:p.x,y:p.y,z:p.z,power:POWER[move]*(r.blocked?.55:1),blocked:r.blocked,level:r.level,loss:r.loss})
 f.do(react(f,r,move));return r
}
function*strike(b,move,pts,dur=MOVES[move].active){const t=b.w.t;b.state='active';let best=9
 while(b.w.t-t<dur){for(const p of pts()){const g=skin(b.foe,p);best=min(best,g);if(g<=.004){const r=land(b,move,p,g);b.state='recover';return r}}yield}
 b.w.ref.miss(b,move);b.w.events.push({t:b.w.t,i:b.i,type:'miss',move,x:b.x,y:b.y,z:b.z,power:.3});b.state='recover';return null}
// ---------- attacks ----------
export function*peck(b,low=0){const M=MOVES.peck;if(!b.w.ref.begin(b,'peck'))return;b.state='windup';b.acc=18;b.vmax=.7;b.to({h:.315,hf:.24,hh:.20,pitch:30*D,flare:1,beak:.2},26);yield*wait(b,M.windup)
 b.reachTo=()=>{const h=b.foe.headP.clone(),c=chest(b.foe);return h.lerp(c,.22+low)};b.to({reach:1,hf:.40,hh:.08,pitch:8*D,beak:.7},42);const[x,z]=at(b,.56);if(b.dist()>.58){b.gx=x;b.gz=z}
 b.ev('jab',{power:.4});yield*strike(b,'peck',()=>[toward(b,b.reachTo())]);b.to({reach:0,beak:0,hf:.29,hh:.16,pitch:20*D},26);halt(b);yield*wait(b,M.recovery)}
export function*wing(b,side=1){const M=MOVES.wing;if(!b.w.ref.begin(b,'wing'))return;b.state='windup';b.turn=20;b.acc=24;b.vmax=1.5;b.face=()=>b.foeYaw()+side*68*D
 b.to({h:.325,pitch:34*D,hf:.20,hh:.24,hs:-.05*side,ws:side,we:1.15,flare:1},26);const near=()=>{if(b.dist()>.37)[b.gx,b.gz]=at(b,.35);else halt(b)};yield*wait(b,M.windup,near);b.ev('flap',{power:.9});b.w0.we=26;b.to({we:-.55,roll:-.20*side})
 yield*strike(b,'wing',()=>(near(),wingPts(b,side)));yield*wait(b,.07);b.face=null;b.turn=12;b.to({ws:0,we:0,hs:0,roll:0,...ST.stalk},13);halt(b);yield*wait(b,M.recovery-.07)}
export function*kick(b,side=1){const M=MOVES.kick;if(!b.w.ref.begin(b,'kick'))return;const f=b.feet[side>0?0:1];b.state='windup';b.acc=18;b.vmax=1.15;b.turn=14
 b.to({h:.318,pitch:52*D,hf:.13,hh:.31,spread:.55,elev:.8,flare:1},24);if(b.dist()>.50)[b.gx,b.gz]=at(b,.48)
 f.ck=30;f.ctl=()=>{const[a,c]=F(b.yaw),[d,e]=S(b.yaw);return V(b.x+a*.13+d*.04*f.s,b.y-.13,b.z+c*.13+e*.04*f.s)};yield*wait(b,M.windup);b.ev('flap',{power:.7})
 f.ck=52;b.to({pitch:66*D,elev:-.3},24);const hip=()=>V(b.x,b.y-.02,b.z);f.ctl=()=>{const t=chest(b.foe),d=t.sub(hip());d.setLength(min(.355,d.length()));return hip().add(d)}
 yield*strike(b,'kick',()=>[toe(b,f)]);f.ck=20;f.ctl=()=>{const[a,c]=F(b.yaw);return V(b.x+a*.12,b.y-.17,b.z+c*.12)};b.to({...ST.stalk,pitch:30*D,spread:.25,elev:.1},13);halt(b);yield*wait(b,.09);b.drop(f);b.to({spread:0,elev:0});yield*wait(b,M.recovery-.09)}
// Every jump: crouch, fly to a point, hold there while striking, land.
function*jump(b,move,{H,gap=.45,kicks,off=.40,after=ST.stalk,peak=80,beat=6.6}){
 const M=MOVES[move],w=b.w;if(!w.ref.begin(b,move))return null;b.state='windup';b.acc=10;halt(b);b.to({h:.200,pitch:2*D,hf:.33,hh:-.01,flare:1,spread:.12,elev:-.1},24);yield*wait(b,M.windup)
 b.ev('launch',{power:clamp(H*1.8)});const vy=sqrt(2*G*H),Tf=(vy+sqrt(max(0,vy*vy-2*G*(.285-b.y))))/G,t0=w.t;b.air=true;b.vy=vy;b.hold=null;b.state='active';b.to({pitch:peak*D,hf:.15,hh:.315},23);b.w0.spread=34;b.w0.elev=40;b.to({spread:1})
 const one=kicks.length===1,hit=kicks.map(()=>false),last=kicks.at(-1);let any=null,beatN=-1
 b.footGoal=f=>{const u=(w.t-t0)/Tf;if(u>.84){b.footK=30;const h=b.home(f.s,0);h.y=max(TOE,b.y-.285);return h}if(u<.09)return f.p.clone().setY(max(TOE,b.y-.30))
  let k=0;kicks.forEach((x,n)=>{if(one||(n%2?-1:1)===f.s)k=max(k,sm(x-(one?.20:.13),x-.02,u)*(1-sm(x+(one?.13:.07),x+(one?.30:.15),u)))});b.footK=k>.05?58:30;const tk=b.tuck(f);if(k<=0)return tk
  const c=chest(b.foe),[sx,sz]=S(b.yaw);c.add(V(sx*f.s*.035,.03+.02*f.s,sz*f.s*.035));const hip=V(b.x,b.y-.03,b.z),d=c.sub(hip);d.setLength(min(.365,max(.20,d.length())));return tk.lerp(hip.add(d),k)}
 while(b.air){const s=w.t-t0,u=s/Tf,ph=s*beat;b.T.elev=(18+58*cos(2*PI*ph))*D*(1-.35*u);const n=Math.floor(ph+.5);if(n!==beatN){beatN=n;if(u<.95)b.ev('flap',{power:mix(1,.7,u)})}
  if(u<last+.03){const T=max(.05,(kicks[0]-u)*Tf),[x,z]=at(b,gap),g=u<kicks[0]?1/T:9,k=1-Math.exp(-30/120);let p=(x-b.x)*g,q=(z-b.z)*g;const n=hypot(p,q),lim=JUMP;if(n>lim){p*=lim/n;q*=lim/n}b.vx+=(p-b.vx)*k;b.vz+=(q-b.vz)*k}
  else if(!b.reb){b.reb=true;const[x,z]=at(b,gap+off),T=max(.08,(1-u)*Tf);b.vx=(x-b.x)/T;b.vz=(z-b.z)/T}
  kicks.forEach((x,i)=>{if(hit[i]||u<x-(one?.10:.07)||u>x+(one?.16:.08))return;for(const f of b.feet){if(!one&&(i%2?-1:1)!==f.s)continue;const p=toe(b,f),g=skin(b.foe,p);if(g<=.006){hit[i]=true;any=land(b,move,p,g)||any;break}}})
  if(u>.62&&u>last)b.to({pitch:44*D,hf:.21,hh:.27},13);if(b.y<=.285&&b.vy<0||u>1.3)break;yield}
 b.reb=false;hit.forEach(h=>{if(!h)w.ref.miss(b,move)});b.state='recover';yield*touch(b,M.recovery,after);return any}
export function*touch(b,settle,after){b.air=false;b.footGoal=null;b.A.h=b.y;b.v.h=b.vy*.85;b.feet.forEach(f=>{f.p.y=TOE;f.air=0;f.sw=null;f.plantT=b.w.t});b.ev('land',{power:.7});b.vx*=.4;b.vz*=.4;b.slide=.14;b.drag=10
 b.to({h:.27,pitch:30*D,hf:.27,hh:.17,spread:.55,elev:.5},15);yield*wait(b,settle*.45);b.to({spread:0,elev:-.05,...after},12);b.w0.spread=14;yield*wait(b,settle*.55);halt(b)}
export const leap=(b,o={})=>jump(b,'leap',{H:.36,kicks:[.44],...o})
export const flurry=(b,o={})=>jump(b,'flurry',{H:.40,kicks:[.28,.44,.60],gap:.43,off:.30,beat:7.5,...o})
export function*fly(b,far=.75){const w=b.w,M=MOVES.over;if(!w.ref.begin(b,'over'))return;b.state='dodge';b.face=b.yaw;halt(b);b.to({h:.2,pitch:2*D,hf:.33,hh:0,spread:.12},24);yield*wait(b,M.windup);b.ev('launch',{power:.9});const H=.58,vy=sqrt(2*G*H),Tf=(vy+sqrt(max(0,vy*vy-2*G*(.285-b.y))))/G,[a,c]=b.dir(),x=b.foe.x+a*far,z=b.foe.z+c*far,t0=w.t;b.air=true;b.vy=vy;b.hold=null;b.vx=(x-b.x)/Tf;b.vz=(z-b.z)/Tf;b.w0.elev=40;b.to({pitch:60*D,hf:.18,hh:.30,spread:1},22);let n=-1
 while(b.air){const s=w.t-t0,p=s*6.4;b.T.elev=(18+58*cos(2*PI*p))*D;const k=Math.floor(p+.5);if(k!==n){n=k;b.ev('flap',{power:.9})}if(b.y<=.285&&b.vy<0)break;yield}b.face=null;b.turn=12;b.state='recover';yield*touch(b,M.recovery,ST.stalk)}
export function*charge(b){const M=MOVES.charge;if(!b.w.ref.begin(b,'charge'))return;b.state='windup';halt(b);b.to({h:.235,pitch:4*D,hf:.33,hh:.02,flare:1,spread:.15},22);yield*wait(b,M.windup)
 b.acc=30;b.vmax=3;b.stepRate=1.5;b.to({h:.265,pitch:14*D,hf:.20,hh:.16,hs:.07,spread:.45,elev:.55},20);b.ev('launch',{power:.35});const pts=()=>{const f=fwd(b);[b.gx,b.gz]=at(b,.05);return[-.05,0,.05].map(k=>ctr(b).addScaledVector(f,.17).add(V(S(b.yaw)[0]*k,.02,S(b.yaw)[1]*k)))}
 const r=yield*strike(b,'charge',pts);b.vmax=r?1.1:1.6;b.acc=16;const[a,c]=b.dir(),k=r?.10:.0;b.gx=b.x+a*k;b.gz=b.z+c*k;b.to({pitch:34*D,hf:.24,hh:.22,hs:0},16);yield*wait(b,.12);b.to({...ST.stalk,spread:0,elev:0},12);yield*wait(b,M.recovery-.12);halt(b)}
// ---------- defences ----------
export function*brace(b,t=MOVES.brace.active){if(!b.w.ref.begin(b,'brace'))return;halt(b);b.to({h:.245,pitch:46*D,hf:.15,hh:.19,spread:.42,elev:.15,flare:1,split:.05},24);yield*wait(b,MOVES.brace.windup);b.state='brace';yield*wait(b,.12);{const e=b.w.t+min(t,MOVES.brace.active)-.12;while(b.w.t<e&&(!b.in||b.in.guard))yield}b.state='recover';b.to({...ST.stalk,spread:0,elev:0},12);yield*wait(b,MOVES.brace.recovery)}
export function*dodge(b,side=1,d=.42){if(!b.w.ref.begin(b,'dodge'))return;b.state='dodge';const[x,z]=S(b.foeYaw()),[a,c]=b.dir();b.acc=34;b.vmax=2.5;b.stepRate=1.6;b.turn=13;b.gx=b.x+x*side*d+a*.08;b.gz=b.z+z*side*d+c*.08;b.to({h:.25,pitch:16*D,hf:.27,hh:.12,roll:.20*side,spread:.35,elev:.4},22);yield*wait(b,MOVES.dodge.active);b.state='recover';b.to({roll:0,spread:0,elev:0,...ST.stalk},14);halt(b);yield*wait(b,MOVES.dodge.recovery)}
export function*back(b,d=.32){if(!b.w.ref.begin(b,'back'))return;b.state='dodge';const[a,c]=b.dir();b.acc=30;b.vmax=2.2;b.stepRate=1.5;b.gx=b.x-a*d;b.gz=b.z-c*d;b.to({h:.31,pitch:38*D,hf:.20,hh:.24,spread:.5,elev:.6},22);yield*wait(b,MOVES.back.active);b.to({...ST.stalk,spread:0,elev:0},13);halt(b);yield*wait(b,MOVES.back.recovery)}
// Neck lock. Both push. Whoever fills the push first throws the other.
export const PUSH=7
export function*lock(b){const w=b.w,o=b.i?1:-1;b.state='lock';b.push=0;b.acc=20;b.vmax=1.5;b.stepRate=1.3;const L=w.lock,t0=L.t
 for(;;){const x=w.t-t0;if(w.lock!==L)return;if(x>MOVES.lock.active){if(w.lock===L){w.lock=null;w.ref.unlock()}yield*back(b,.34);return}
  const[p,r]=w.b,adv=clamp((p.push-r.push)/PUSH,-1,1);if(b.i===0){L.h+=.9/120;L.c[0]+=cos(L.h)*adv*.0022;L.c[1]-=sin(L.h)*adv*.0022}
  const R=mix(L.r,.160,sm(0,.35,x)),s=w.t*2*PI*1.7+b.i*1.7,ahead=clamp((b.push-b.foe.push)/PUSH);b.gx=L.c[0]+o*R*cos(L.h);b.gz=L.c[1]-o*R*sin(L.h)
  b.to({h:.315+.02*ahead+.018*sin(s),pitch:(42+12*ahead+9*sin(s+.6))*D,hf:.235+.03*sin(s*1.3),hh:.235+.05*ahead+.05*sin(s*.8),hs:.075*o+.02*sin(s),flare:1,spread:.10+.42*max(0,sin(s*.9+b.i*2))**4,elev:.1+.8*max(0,sin(s*1.8))},17)
  if(x>.35&&b.push>=PUSH){w.lock=null;b.do(heave(b));b.foe.do(held(b.foe));yield}yield}}
export function*held(b){b.state='hit';halt(b);yield*wait(b,.4)}
export function*heave(b){const M=MOVES.throw;const ok=b.w.ref.begin(b,'throw');b.w.ref.unlock();if(!ok)return;b.state='windup';b.to({h:.25,pitch:20*D,hs:0,spread:.5,elev:-.4},24);yield*wait(b,M.windup);b.acc=20;b.vmax=1.6;[b.gx,b.gz]=at(b,.12);b.to({h:.345,pitch:58*D,hf:.22,hh:.27,elev:.9,spread:.8},26);yield*strike(b,'throw',()=>[chest(b),ctr(b).addScaledVector(fwd(b),.17),ctr(b).addScaledVector(fwd(b),.21)]);b.to({...ST.stalk,spread:0,elev:0},12);halt(b);yield*wait(b,M.recovery)}
// ---------- being hit ----------
export function*react(b,r,move){
 const[a,c]=b.dir(),lv=r.level,go=(d,t)=>{const k=3.1;b.vx=-a*d*k/(1-Math.exp(-k*t));b.vz=-c*d*k/(1-Math.exp(-k*t));b.slide=t;b.drag=k}
 b.w.lock&&(b.w.lock=null,b.w.ref.unlock());b.state='hit';b.hv.x-=a*(lv==='flick'?2.6:2.0);b.hv.z-=c*(lv==='flick'?2.6:2.0);b.hv.y+=lv==='flick'?.5:1.1
 if(b.air&&lv!=='down'&&lv!=='stagger'){b.vx=-a*r.push*2.2;b.vz=-c*r.push*2.2;b.to({pitch:60*D,spread:1,elev:.8,beak:.6},24);while(b.air&&b.y>.285)yield;yield*touch(b,.3,ST.stalk);return}
 if(b.air){b.air=false;b.A.h=b.y;b.v.h=min(b.vy,-.4);b.feet.forEach(f=>{f.sw=null})}
 b.stepRate=1.35
 if(lv==='blocked'){go(r.push,.2);b.to({h:.232,pitch:52*D,spread:.5,elev:.05,beak:.3},26);yield*wait(b,.24);b.to({...ST.stalk,spread:0,elev:0},12);yield*wait(b,.12);halt(b);return}
 if(lv==='flick'){go(r.push,.14);b.to({pitch:34*D,hf:.21,hh:.24,hs:.05*(b.i?1:-1),beak:.55,tilt:.3,spread:.14},26);yield*wait(b,.15);b.to({...ST.stalk,hs:0,beak:0,tilt:0,spread:0},16);yield*wait(b,.12);halt(b);return}
 if(lv==='rock'){go(r.push,.26);b.to({h:.275,pitch:54*D,hf:.14,hh:.26,beak:.7,spread:.7,elev:.75,roll:.12*(b.i?-1:1)},26);b.ev('flap',{power:.6});yield*wait(b,.16);b.to({elev:-.2,roll:0},20);yield*wait(b,.14);b.to({...ST.stalk,spread:0,elev:0,beak:0},13);yield*wait(b,.16);halt(b);return}
 const sit=lv==='down'?1:.45;go(r.push,.42);b.to({h:mix(.27,.185,sit),pitch:mix(44,58,sit)*D,hf:.15,hh:.25,spread:.95,elev:.85,beak:.8,flare:.9,roll:(b.i?-1:1)*.18*sit},24);b.ev('flap',{power:.9});yield*wait(b,.13);b.to({elev:-.35},22);yield*wait(b,.13);b.to({elev:.65},24);b.ev('flap',{power:.6});yield*wait(b,.13);b.to({elev:-.2,spread:.7,beak:.2},18);yield*wait(b,.12)
 if(lv!=='down'){b.to({...ST.stalk,spread:.2,elev:0,roll:0,beak:0},10);yield*wait(b,.24);b.to({spread:0});halt(b);return}
 // Down: the head sinks through the count until the beak meets the soil. Pushing buys the way up.
 halt(b);b.state='down';b.mash=0;const T=b.w.t;for(;;){const k=b.w.ref.over?1:clamp((b.w.t-T)/(BOUT.count-.5)),m=sm(.15,1,k),s=sin(b.w.t*7.5),lift=.05*clamp(b.mash/need(b));b.to({h:.183+lift*.5,pitch:mix(15,-6,m)*D+.03*s,hf:mix(.24,.265,m),hh:mix(.10,-.145,m)+.010*s*(1-m)+lift,flare:mix(.5,.15,m),spread:.10+lift*3,elev:-.25+lift*6,roll:.05,beak:.25+.12*s},7)
  if(b.w.t-T>.7&&b.mash>=need(b)&&!b.w.ref.over){b.do(rise(b));yield}yield}}
export const need=b=>5+4*b.w.ref.s[b.i].downs
export function*rise(b){if(!b.w.ref.rise(b))return;b.state='rising';b.to({h:.25,pitch:26*D,hf:.24,hh:.17,spread:.45,elev:.2},9);b.ev('flap',{power:.5});yield*wait(b,.3);b.to({...ST.alert,spread:0,elev:0},8);yield*wait(b,.12);b.to(ST.stalk,10)}
// Beaten: beak down, then it gathers itself and walks off.
export function*lie(b){b.state='down';b.to({h:.183,pitch:-6*D,hf:.265,hh:-.145,flare:.15,spread:.08,elev:-.25},6);yield*wait(b,1.4);yield*leave(b,atan2(-b.z,b.x))}
export function*leave(b,out){b.to({...ST.alert,flare:.1},6);yield*wait(b,.5);yield*shake(b);b.face=out;b.turn=4.5;b.to({...ST.walk,hh:.16},5);yield*wait(b,.4);b.vmax=.40;b.gx=b.x+cos(out)*3;b.gz=b.z-sin(out)*3;for(;;)yield}
export function*victory(b,face){b.to({...ST.alert,flare:.8},6);yield*wait(b,.35);b.face=face??b.yaw;b.turn=5;yield*wait(b,.45);yield*display(b,5);yield*wait(b,.2);yield*crow(b);b.face=b.yaw;for(;;)yield}
export {under} from './sim.js'
