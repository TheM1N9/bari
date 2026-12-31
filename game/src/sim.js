// Fighter simulation. Every action is a reusable generator that steers springs, feet and flight.
import * as T from 'three'
import {V,clamp} from './solve.js'
import {solve,limbs,skin} from './body.js'
import {Referee} from './rules.js'
export const HZ=120
const DT=1/HZ
const {sin,cos,PI,hypot,abs,min,max,exp,sqrt,atan2}=Math,D=PI/180,TOE=.012,G=9.81
export const sm=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)},mix=(a,b,t)=>a+(b-a)*t
const wrap=a=>atan2(sin(a),cos(a))
let seed=20170113;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
export const F=y=>[cos(y),-sin(y)],S=y=>[sin(y),cos(y)]
// Body height, pitch, head reach forward and above the body centre, hackle.
export const ST={alert:{h:.322,pitch:34*D,hf:.215,hh:.265,flare:.12},walk:{h:.315,pitch:24*D,hf:.255,hh:.215,flare:.2},stalk:{h:.300,pitch:14*D,hf:.345,hh:.105,flare:.75},low:{h:.288,pitch:10*D,hf:.385,hh:.015,flare:1},crouch:{h:.205,pitch:0,hf:.36,hh:-.03,flare:1},tall:{h:.335,pitch:46*D,hf:.13,hh:.335,flare:.3}}
const CH=['h','pitch','roll','hf','hh','hs','flare','spread','elev','beak','lookUp','tilt','tailUp','reach','ws','we']
export class Fighter{
 constructor(w,i,x,z,yaw){Object.assign(this,{w,i,x,z,yaw,yv:0,vx:0,vz:0,vy:0,y:.32,air:false,slide:0,vmax:.5,acc:4,gx:x,gz:z,split:.02,turn:9,tail:0,tv:0,look:null,over:null,stepRate:1})
  this.A={roll:0,hs:0,spread:0,elev:0,beak:0,lookUp:0,tilt:0,tailUp:0,reach:0,ws:0,we:0,...ST.alert};this.v=Object.fromEntries(CH.map(c=>[c,0]));this.T={...this.A};this.w0={h:13,pitch:11,roll:14,hf:14,hh:14,hs:12,flare:9,spread:26,elev:34,beak:24,lookUp:8,tilt:20,tailUp:9,reach:40,ws:30,we:34};this.w00={...this.w0};this.state='ready';this.act=null;this.idle=true
  this.feet=[1,-1].map(s=>{const p=this.home(s);return{s,p,air:0,sw:null,plantT:0}});this.hold=null;this.headP=this.headGoal();this.hv=V();this.face=null;this.nextSac=R();this.sac=[0,0]}
 get foe(){return this.w.b[1-this.i]}
 to(o,k){Object.assign(this.T,o);if(k)for(const c in o)this.w0[c]=k;return this}
 dist(){return hypot(this.x-this.foe.x,this.z-this.foe.z)}
 dir(){const a=this.foe.x-this.x,b=this.foe.z-this.z,n=hypot(a,b)||1;return[a/n,b/n]}
 foeYaw(){const[a,b]=this.dir();return atan2(-b,a)}
 home(s,lead=.1){const[a,b]=F(this.yaw),[c,d]=S(this.yaw),f=.028+s*this.split-.05*sin(max(0,this.A.pitch-.5)),l=.060;return V(this.x+a*f+c*s*l+this.vx*lead,TOE,this.z+b*f+d*s*l+this.vz*lead)}
 headGoal(){const g=this.headBase(),k=clamp(this.A.reach);if(this.reachTo&&k>.01){g.lerp(this.reachTo(),k);const c=V(this.x,this.y+.04,this.z),d=g.clone().sub(c),n=d.length();if(n>.50)g.copy(c.addScaledVector(d,.50/n))}return g}
 clear(){Object.assign(this,{footGoal:null,face:null,spin:0,grav:0,acc:4,vmax:.5,stepRate:1,turn:9,state:'ready'});this.w0={...this.w00};for(const f of this.feet)this.drop(f);this.to({reach:0,ws:0,we:0,hs:0,roll:0,tilt:0,beak:0,lookUp:0})}
 drop(f){if(!f.ctl)return;f.ctl=null;if(!this.air)f.sw={u:0,d:.15,from:f.p.clone(),to:this.home(f.s,.05),lift:.012}}
 do(g){this.clear();this.act=g;this.idle=false;return this}
 headBase(){const[a,b]=F(this.yaw),[c,d]=S(this.yaw),A=this.A;return V(this.x+a*A.hf+c*A.hs,max(.06,this.y+A.hh),this.z+b*A.hf+d*A.hs)}
 q(){return new T.Quaternion().setFromEuler(new T.Euler(this.A.roll,this.yaw,this.A.pitch,'YZX'))}
 ev(type,o={}){this.w.events.push({t:this.w.t,i:this.i,type,x:this.x,y:this.y,z:this.z,...o})}
 tick(){
  const {A,v,T:G0,w0,w}=this
  for(const c of CH){const o=w0[c];v[c]+=((G0[c]-A[c])*o*o-2*o*(c==='h'?.62:.85)*v[c])*DT;A[c]+=v[c]*DT}
  A.spread=clamp(A.spread);A.flare=clamp(A.flare,0,1.1);A.h=max(.145,A.h)
  const want=this.face===null?this.foeYaw():typeof this.face==='function'?this.face():this.face
  const e=wrap(want-this.yaw);this.yv+=(e*this.turn*this.turn-1.9*this.turn*this.yv)*DT;this.yv=clamp(this.yv,-(this.spin||11),this.spin||11);this.yaw+=this.yv*DT
  if(this.air){this.vy-=G*(this.grav||.86)*DT;this.y+=this.vy*DT;this.x+=this.vx*DT;this.z+=this.vz*DT}
  else{
   if(this.slide>0){this.slide-=DT;const k=exp(-this.drag*DT);this.vx*=k;this.vz*=k}
   else{let a=this.gx-this.x,b=this.gz-this.z;const d=hypot(a,b)||1e-6,s=min(this.vmax,d*6);a=a/d*s-this.vx;b=b/d*s-this.vz;const n=hypot(a,b)||1e-6,k=min(1,this.acc*DT/n);this.vx+=a*k;this.vz+=b*k}
   this.x+=this.vx*DT;this.z+=this.vz*DT
   const sp=hypot(this.vx,this.vz);this.y=A.h+.007*min(1,sp*2)*abs(sin((this.feet[0].plantT-w.t)*9))
  }
  // Feet: planted until the body leaves them behind, then one quick step.
  const sp=hypot(this.vx,this.vz)
  for(const f of this.feet){
   const o=this.feet[f.s>0?1:0]
   if(f.ctl){f.p.lerp(f.ctl(f),1-exp(-(f.ck||40)*DT));f.p.y=max(TOE,f.p.y);f.air=clamp((f.p.y-TOE)/.05);f.sw=null;if(!this.air)continue}
   if(this.air){const g=this.footGoal?this.footGoal(f):this.tuck(f);const k=1-exp(-(this.footK||26)*DT);f.p.lerp(g,k)
    f.p.y=max(TOE,f.p.y);f.air=clamp((f.p.y-TOE)/.05);f.sw=null;continue}
   // A kick or aerial hit can hand an elevated foot back to the gait.
   // Carry that height through the stride so the ankle descends with the hip.
   if(f.sw){const s=f.sw;s.u+=DT/s.d;const u=clamp(s.u),g=this.home(f.s,.10+(1-u)*s.d*.6);s.to.lerp(g,.18);f.p.lerpVectors(s.from,s.to,u*u*(3-2*u));f.p.y+=s.lift*sin(PI*pow(u,.8));f.air=clamp((f.p.y-TOE)/.05)
    if(u>=1){f.p.y=TOE;f.air=0;f.sw=null;f.plantT=w.t;w.events.push({t:w.t,i:this.i,type:'step',x:f.p.x,y:0,z:f.p.z,power:clamp(sp*.6,.08,1)})}}
   else{f.air=0;const err=f.p.distanceTo(this.home(f.s,.03)),lim=.045+.03*min(1,sp);if(err>lim&&(!o.sw||err>.17||o.sw.u>.75)&&w.t-f.plantT>.04)f.sw={u:0,d:clamp(.23-.085*sp,.095,.23)/this.stepRate,from:f.p.clone(),to:this.home(f.s,.15),lift:.028+.03*min(1.4,sp)}}
  }
  // Head: hold still in space, then dart to the new place.
  const g=this.headGoal();if(!this.hold)this.hold=g.clone();const hx=hypot(g.x-this.hold.x,g.z-this.hold.z),quick=this.air||this.slide>0||sp>1.3||this.A.reach>.05
  if(quick)this.hold.copy(g);else{this.hold.y=g.y;if(hx>.042){this.hold.x=g.x+this.vx*.075;this.hold.z=g.z+this.vz*.075}}
  const hk=quick?44:32;for(const c of['x','y','z']){this.hv[c]+=((this.hold[c]-this.headP[c])*hk*hk-1.75*hk*this.hv[c])*DT;this.headP[c]+=this.hv[c]*DT}
  if(w.t>this.nextSac){this.nextSac=w.t+.25+R()*.9;this.sac=[(R()-.5)*.34,(R()-.5)*.30]}
  // Tail lags behind pitch and vertical motion.
  const fr=-this.v.pitch*6-(this.air?this.vy:this.v.h)*9+(G0.tailUp-A.tailUp)*0;this.tv+=(fr-150*this.tail-12*this.tv)*DT;this.tail=clamp(this.tail+this.tv*DT,-.55,.55)
 }
 tuck(f){const q=this.q();const p=V(.045+.02*f.s,-.165,f.s*.045).applyQuaternion(q);return p.add(V(this.x,this.y,this.z))}
 snap(){
  const s={t:this.w.t,p:V(this.x,this.y,this.z),yaw:this.yaw,pitch:this.A.pitch,roll:this.A.roll,head:this.headP.clone(),spread:this.A.spread,elev:this.A.elev,flare:this.A.flare*(1-(this.press||0)),tail:clamp(this.tail-this.A.tailUp,-.9,.6),beak:this.A.beak,lookUp:this.A.lookUp,sac:this.sac,ws:this.A.ws,we:this.A.we,roomR:this.room?.[0]??1,roomL:this.room?.[1]??1,bal:this.w.ref.s[this.i].bal,sta:this.w.ref.s[this.i].sta,downFor:this.w.ref.s[this.i].down?this.w.t-this.w.ref.s[this.i].downAt:-1,tilt:this.A.tilt,look:this.look,feet:this.feet.map(f=>({p:f.p.clone(),air:f.air,td:f.td?.clone(),un:f.un?.clone()}))}
  return this.over?this.over(s):s
 }
}
const fin=(s,b)=>{s.q=new T.Quaternion().setFromEuler(new T.Euler(s.roll,s.yaw,s.pitch,'YZX'))
  s.feet.forEach((f,j)=>{
    if(f.air<=0)return
    const y0=f.p.y
    // The foot trails the vault in world space. Keep the hock folded below
    // the pelvis when the body overtakes the ankle during retraction.
    const hip=V(-.012,-.030,(j?-1:1)*.046).applyQuaternion(s.q).add(s.p)
    const lateral=(f.p.x-hip.x)**2+(f.p.z-hip.z)**2
    if(lateral<.12**2){
     const clearance=sqrt(.12**2-lateral)
     const blend=sm(.12,.08,sqrt(lateral))
     f.p.y=min(f.p.y,mix(f.p.y,hip.y-.003-clearance,blend))
    }
    // Folding the leg may not press the foot into the bird below.
    if(b&&f.p.y<y0-.002&&b.dist()<.9)for(let n=0;n<4&&skin(b.foe,f.p)<.016;n++)f.p.y=mix(f.p.y,y0,n===3?1:.4)
    f.p.y=max(TOE,f.p.y)
    f.air=clamp((f.p.y-TOE)/.05)
  })
  return s
}
const pow=Math.pow
export class World{
 constructor(places=[[-.75,0,0],[.75,0,PI]]){this.t=0;this.k=0;this.events=[];this.ref=new Referee(this);this.b=[];places.forEach((p,i)=>this.b.push(new Fighter(this,i,...p)));this.prev=this.now=this.b.map(b=>fin(b.snap()))}
 place(places){this.b=places.map((p,i)=>new Fighter(this,i,...p));this.prev=this.now=this.b.map(b=>fin(b.snap()))}
 step(){const[a,b]=this.b;a.tick();b.tick()
  solve(this);limbs(this,DT)
  this.ref.tick(DT);this.prev=this.now;this.now=this.b.map(b=>fin(b.snap(),b));this.k++;this.t=this.k*DT}
}
// A drawing pose between two simulation steps, so slow motion stays smooth.
export function between(p,q,u){const l=(a,b)=>a.clone().lerp(b,u),s={...q,p:l(p.p,q.p),head:l(p.head,q.head),q:p.q.clone().slerp(q.q,u),feet:q.feet.map((f,j)=>({p:l(p.feet[j].p,f.p),air:mix(p.feet[j].air,f.air,u),td:f.td,un:f.un}))};for(const k of['t','yaw','pitch','roll','spread','elev','flare','tail','beak','lookUp','tilt','ws','we','roomR','roomL'])s[k]=mix(p[k],q[k],u);return s}
// ---------- actions ----------
export function*until(b,t,fn){while(b.w.t<t){fn?.();yield}}
export function*wait(b,d,fn){const t=b.w.t;while(b.w.t-t<d){fn?.((b.w.t-t)/d,b.w.t-t);yield}}
export const halt=b=>{b.gx=b.x+b.vx*.05;b.gz=b.z+b.vz*.05}
export function*shake(b){b.to({...ST.alert,h:.31,flare:1.05,tailUp:.1},12);const t=b.w.t;b.ev('ruffle',{power:.7});b.w0.roll=60;while(b.w.t-t<.62){const s=b.w.t-t;b.T.roll=.24*sin(s*2*PI*8.5)*sm(0,.08,s)*(1-sm(.35,.62,s));b.T.spread=.16*(1-sm(.3,.6,s));b.T.tilt=.35*sin(s*2*PI*8.5+1)*(1-sm(.3,.6,s));yield}b.w0.roll=14;b.to({roll:0,spread:0,tilt:0})}
export function*display(b,n=4){b.to({...ST.tall,h:.35,pitch:54*D,hf:.10,hh:.34},11);yield*wait(b,.18);b.to({spread:1},20);const t=b.w.t,f=4.6;let l=-1;while(b.w.t-t<n/f){const s=(b.w.t-t)*f;b.T.elev=(20+62*cos(2*PI*s))*D;const k=Math.floor(s+.5);if(k!==l){l=k;b.ev('flap',{power:.9,show:1})}yield}b.to({spread:0,elev:0,...ST.alert},12)}
export function*crow(b){b.face=b.yaw;b.to({...ST.tall,pitch:40*D,hf:.19,hh:.27},8);yield*wait(b,.35);b.ev('crow');b.to({pitch:52*D,hf:.125,hh:.365,lookUp:.42,flare:.55},13)
 const N=b.i?[.09,.07,.23,.04,.40,.07,1.14]:[.69,.13,.73];for(let k=0;k<N.length;k++){const last=k===N.length-1;b.to({beak:k%2?.25:last?1:.8},36);if(last)b.to({lookUp:.55,hh:.385,hf:.14,flare:.8},16);yield*wait(b,N[k])}
 b.to({beak:.15,lookUp:.1},10);yield*wait(b,.25);b.to({...ST.alert,lookUp:0,beak:0},7);yield*wait(b,.4);b.face=null}
// Slip under a leaping bird and come up behind it.
export function*under(b,far=.62){if(!b.w.ref.begin(b,'under'))return;b.state='dodge';const[a,c]=b.dir(),d=b.dist();b.face=b.yaw;b.acc=22;b.vmax=2.7;b.stepRate=1.3;b.to({h:.185,pitch:-6*D,hf:.37,hh:-.05,spread:.1},26);b.gx=b.x+a*(d+far*.6);b.gz=b.z+c*(d+far*.6);yield*wait(b,.36);b.to({h:.27,pitch:12*D,hf:.33,hh:.06},14);b.vmax=1.6;yield*wait(b,.12);b.face=null;b.turn=15;b.stepRate=1.15;b.to({...ST.stalk,spread:.35,elev:.3},14);yield*wait(b,.3);b.to({spread:0,elev:0});yield*wait(b,.15);b.turn=9;b.acc=4;b.vmax=.5;b.stepRate=1}
export{D,wrap,TOE,DT}
