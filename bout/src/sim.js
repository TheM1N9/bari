// Fighter simulation. Every action is a reusable generator that steers springs, feet and flight.
import * as T from 'three'
import {baked,RATE as CR,V,clamp} from './solve.js'
import {T0 as C0} from './track.js'
export const HZ=120,DT=1/HZ
const {sin,cos,PI,hypot,abs,min,max,exp,sqrt,atan2}=Math,D=PI/180,TOE=.012,G=9.81
export const sm=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)},mix=(a,b,t)=>a+(b-a)*t
const wrap=a=>atan2(sin(a),cos(a))
let seed=20170113;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
export const F=y=>[cos(y),-sin(y)],S=y=>[sin(y),cos(y)]
// Body height, pitch, head reach forward and above the body centre, hackle.
export const ST={alert:{h:.322,pitch:34*D,hf:.215,hh:.265,flare:.12},walk:{h:.315,pitch:24*D,hf:.255,hh:.215,flare:.2},stalk:{h:.300,pitch:14*D,hf:.345,hh:.105,flare:.75},low:{h:.288,pitch:10*D,hf:.385,hh:.015,flare:1},crouch:{h:.205,pitch:0,hf:.36,hh:-.03,flare:1},tall:{h:.335,pitch:46*D,hf:.13,hh:.335,flare:.3}}
const CH=['h','pitch','roll','hf','hh','hs','flare','spread','elev','beak','lookUp','tilt','tailUp']
export class Fighter{
 constructor(w,i,x,z,yaw){Object.assign(this,{w,i,x,z,yaw,yv:0,vx:0,vz:0,vy:0,y:.32,air:false,slide:0,vmax:.5,acc:4,gx:x,gz:z,split:.02,turn:9,tail:0,tv:0,look:null,over:null,stepRate:1})
  this.A={roll:0,hs:0,spread:0,elev:0,beak:0,lookUp:0,tilt:0,tailUp:0,...ST.alert};this.v=Object.fromEntries(CH.map(c=>[c,0]));this.T={...this.A};this.w0={h:13,pitch:11,roll:14,hf:14,hh:14,hs:12,flare:9,spread:26,elev:34,beak:24,lookUp:8,tilt:20,tailUp:9}
  this.feet=[1,-1].map(s=>{const p=this.home(s);return{s,p,air:0,sw:null,plantT:0}});this.hold=null;this.headP=this.headGoal();this.hv=V();this.face=null;this.nextSac=R();this.sac=[0,0]}
 get foe(){return this.w.b[1-this.i]}
 to(o,k){Object.assign(this.T,o);if(k)for(const c in o)this.w0[c]=k;return this}
 dist(){return hypot(this.x-this.foe.x,this.z-this.foe.z)}
 dir(){const a=this.foe.x-this.x,b=this.foe.z-this.z,n=hypot(a,b)||1;return[a/n,b/n]}
 foeYaw(){const[a,b]=this.dir();return atan2(-b,a)}
 home(s,lead=.1){const[a,b]=F(this.yaw),[c,d]=S(this.yaw),f=.028+s*this.split-.05*sin(max(0,this.A.pitch-.5)),l=.060;return V(this.x+a*f+c*s*l+this.vx*lead,TOE,this.z+b*f+d*s*l+this.vz*lead)}
 headGoal(){const[a,b]=F(this.yaw),[c,d]=S(this.yaw),A=this.A;return V(this.x+a*A.hf+c*A.hs,max(.06,this.y+A.hh),this.z+b*A.hf+d*A.hs)}
 q(){return new T.Quaternion().setFromEuler(new T.Euler(this.A.roll,this.yaw,this.A.pitch,'YZX'))}
 ev(type,o={}){this.w.events.push({t:this.w.t,i:this.i,type,x:this.x,y:this.y,z:this.z,...o})}
 tick(){
  const {A,v,T:G0,w0,w}=this
  for(const c of CH){const o=w0[c];v[c]+=((G0[c]-A[c])*o*o-2*o*(c==='h'?.62:.85)*v[c])*DT;A[c]+=v[c]*DT}
  A.spread=clamp(A.spread);A.flare=clamp(A.flare,0,1.1);A.h=max(.145,A.h)
  const want=this.face===null?this.foeYaw():typeof this.face==='function'?this.face():this.face
  const e=wrap(want-this.yaw);this.yv+=(e*this.turn*this.turn-1.9*this.turn*this.yv)*DT;this.yv=clamp(this.yv,-11,11);this.yaw+=this.yv*DT
  if(this.air){this.vy-=G*.86*DT;this.y+=this.vy*DT;this.x+=this.vx*DT;this.z+=this.vz*DT}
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
   if(this.air){const g=this.footGoal?this.footGoal(f):this.tuck(f);const k=1-exp(-(this.footK||26)*DT);f.p.lerp(g,k)
    f.p.y=max(TOE,f.p.y);f.air=clamp((f.p.y-TOE)/.05);f.sw=null;continue}
   if(f.sw){const s=f.sw;s.u+=DT/s.d;const u=clamp(s.u),g=this.home(f.s,.10+(1-u)*s.d*.6);s.to.lerp(g,.18);f.p.lerpVectors(s.from,s.to,u*u*(3-2*u));f.p.y=TOE+s.lift*sin(PI*pow(u,.8));f.air=clamp((f.p.y-TOE)/.05)
    if(u>=1){f.p.y=TOE;f.air=0;f.sw=null;f.plantT=w.t;w.events.push({t:w.t,i:this.i,type:'step',x:f.p.x,y:0,z:f.p.z,power:clamp(sp*.6,.08,1)})}}
   else{f.air=0;const err=f.p.distanceTo(this.home(f.s,.03)),lim=.045+.03*min(1,sp);if(err>lim&&(!o.sw||err>.17||o.sw.u>.75)&&w.t-f.plantT>.04)f.sw={u:0,d:clamp(.23-.085*sp,.095,.23)/this.stepRate,from:f.p.clone(),to:this.home(f.s,.15),lift:.028+.03*min(1.4,sp)}}
  }
  // Head: hold still in space, then dart to the new place.
  const g=this.headGoal();if(!this.hold)this.hold=g.clone();const hx=hypot(g.x-this.hold.x,g.z-this.hold.z),quick=this.air||this.slide>0||sp>1.3
  if(quick)this.hold.copy(g);else{this.hold.y=g.y;if(hx>.042){this.hold.x=g.x+this.vx*.075;this.hold.z=g.z+this.vz*.075}}
  const hk=quick?44:32;for(const c of['x','y','z']){this.hv[c]+=((this.hold[c]-this.headP[c])*hk*hk-1.75*hk*this.hv[c])*DT;this.headP[c]+=this.hv[c]*DT}
  if(w.t>this.nextSac){this.nextSac=w.t+.25+R()*.9;this.sac=[(R()-.5)*.34,(R()-.5)*.30]}
  // Tail lags behind pitch and vertical motion.
  const fr=-this.v.pitch*6-(this.air?this.vy:this.v.h)*9+(G0.tailUp-A.tailUp)*0;this.tv+=(fr-150*this.tail-12*this.tv)*DT;this.tail=clamp(this.tail+this.tv*DT,-.55,.55)
 }
 tuck(f){const q=this.q();const p=V(.045+.02*f.s,-.165,f.s*.045).applyQuaternion(q);return p.add(V(this.x,this.y,this.z))}
 snap(){
  const s={t:this.w.t,p:V(this.x,this.y,this.z),yaw:this.yaw,pitch:this.A.pitch,roll:this.A.roll,head:this.headP.clone(),spread:this.A.spread,elev:this.A.elev,flare:this.A.flare,tail:clamp(this.tail-this.A.tailUp,-.9,.6),beak:this.A.beak,lookUp:this.A.lookUp,sac:this.sac,tilt:this.A.tilt,look:this.look,feet:this.feet.map(f=>({p:f.p.clone(),air:f.air}))}
  return this.over?this.over(s):s
 }
}
const fin=s=>{s.q=new T.Quaternion().setFromEuler(new T.Euler(s.roll,s.yaw,s.pitch,'YZX'))
  s.feet.forEach((f,j)=>{
    if(f.air<=0)return
    // The foot trails the vault in world space. Keep the hock folded below
    // the pelvis when the body overtakes the ankle during retraction.
    const hip=V(-.012,-.030,(j?-1:1)*.046).applyQuaternion(s.q).add(s.p)
    const lateral=(f.p.x-hip.x)**2+(f.p.z-hip.z)**2
    if(lateral<.12**2){
     const clearance=sqrt(.12**2-lateral)
     const blend=sm(.12,.08,sqrt(lateral))
     f.p.y=min(f.p.y,mix(f.p.y,hip.y-.003-clearance,blend))
    }
    f.p.y=max(TOE,f.p.y)
    f.air=clamp((f.p.y-TOE)/.05)
  })
  return s
}
const pow=Math.pow
export class World{
 constructor(){this.t=0;this.events=[];this.b=[new Fighter(this,0,-1.55,.42,0),new Fighter(this,1,1.5,-.38,PI)];this.frames=[[],[]] }
 run(scripts,T1){
  const g=this.b.map((b,i)=>scripts[i](b,this))
  for(let k=0;k<=T1*HZ;k++){this.t=k*DT;g.forEach(x=>x.next());this.b.forEach(b=>b.tick())
   // Bodies cannot share space.
   const[a,b]=this.b;if(!a.over){const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz)||1e-6,vert=abs(a.y-b.y),need=(.33+.05*max(0,.8-abs(a.A.pitch+b.A.pitch)))*sqrt(max(0,1-(vert/.34)**2));if(d<need){const o=(need-d)*.5*.35;a.x-=dx/d*o;a.z-=dz/d*o;b.x+=dx/d*o;b.z+=dz/d*o}
   const g=b.headP.clone().sub(a.headP),h=g.length()||1e-6;if(h<.125){g.multiplyScalar((.125-h)*.5/h);a.headP.sub(g);b.headP.add(g)}} // nor can heads
   this.b.forEach((b,i)=>this.frames[i].push(fin(b.snap())))}
  return this
 }
}
// ---------- actions ----------
export function*until(b,t,fn){while(b.w.t<t){fn?.();yield}}
export function*wait(b,d,fn){const t=b.w.t;while(b.w.t-t<d){fn?.((b.w.t-t)/d,b.w.t-t);yield}}
export const halt=b=>{b.gx=b.x+b.vx*.05;b.gz=b.z+b.vz*.05}
// Low bobbing stare, answered by the other bird.
export function*stare(b,t1,phase=0,amp=1,gap=0){const w=b.w,t0=w.t;while(w.t<t1){const p=(w.t-t0)*2*PI/1.18+phase,k=pow(.5+.5*sin(p),1.6);b.to({...ST.low,hh:-.015+.115*k*amp,hf:.385-.035*k*amp,pitch:(8+9*k*amp)*D,flare:.92+.12*k});if(gap){const[a,c]=b.dir(),d=b.dist();b.vmax=.32;b.gx=b.x+a*(d-gap)*.5;b.gz=b.z+c*(d-gap)*.5}yield}}
export function*feint(b,reach=.13){const[a,c]=b.dir(),x=b.x,z=b.z;b.acc=16;b.vmax=1.7;b.to({...ST.low,hf:.43,hh:.05,spread:.22,elev:.3,h:.265},20);b.gx=x+a*reach;b.gz=z+c*reach;yield*wait(b,.15);b.to({beak:.7},30);yield*wait(b,.07);b.gx=x-a*.05;b.gz=z-c*.05;b.vmax=1;b.to({...ST.stalk,spread:0,elev:0,beak:0});yield*wait(b,.32);b.acc=4;b.vmax=.5;b.to({hf:.385},14)}
export function*flinch(b,back=.14){const[a,c]=b.dir();b.acc=14;b.vmax=1.6;b.gx=b.x-a*back;b.gz=b.z-c*back;b.to({h:.31,pitch:32*D,hf:.26,hh:.21,spread:.3,elev:.35},19);yield*wait(b,.24);b.to({...ST.stalk,spread:0,elev:0});b.acc=4;b.vmax=.5;yield*wait(b,.25)}
// Crouch, spring, beat the wings, throw both feet forward, land.
export function*leap(b,{H=.36,land,crouch=.13,kick=.42,aim,peak=80,beat=6.4,settle=.34,trail=0,after=ST.low,over=false,strike}={}){
 const w=b.w;let done=false;if(over)b.face=b.yaw;b.acc=10;halt(b);b.to({h:.200,pitch:2*D,hf:.33,hh:-.01,flare:1,spread:.12,elev:-.1,beak:0},24);yield*wait(b,crouch)
 b.ev('launch',{power:clamp(H*1.8)});const g=G*.86,vy=sqrt(2*g*H),y0=b.y,Tf=(vy+sqrt(max(0,vy*vy-2*g*(.285-y0))))/g,L=typeof land==='function'?land():land
 b.air=true;b.vy=vy;b.vx=(L[0]-b.x)/Tf;b.vz=(L[1]-b.z)/Tf;b.hold=null
 b.to({pitch:peak*D,hf:.15,hh:.315},23);b.to({spread:1},34)
 const hit=typeof aim==='function'?aim:()=>{const[a,c]=b.dir(),k=.10*cos(b.foe.A.pitch)+.02;return V(b.foe.x-a*k,b.foe.y+.03+.10*sin(b.foe.A.pitch),b.foe.z-c*k)};let lastB=-1
 b.footGoal=f=>{const u=(w.t-t0)/Tf,tk=b.tuck(f)
  if(u>.80){b.footK=30;const h=b.home(f.s,.0);h.y=max(TOE,b.y-.285);return h}
  if(u<.10)return f.p.clone().setY(max(TOE,b.y-.30))
  const k=sm(kick-.20,kick-.02,u-.05*f.s*trail)*(1-sm(kick+.12,kick+.30,u));b.footK=k>.05?46:28
  if(k<=0)return tk;const c=hit(),[sx,sz]=S(b.yaw);c.x+=sx*f.s*.045;c.z+=sz*f.s*.045;c.y+=.035*f.s*(trail?1:.6);const hip=V(b.x,b.y-.03,b.z),d=c.sub(hip);d.setLength(min(.37,max(.27,d.length())));return tk.lerp(hip.add(d),k)}
 const t0=w.t
 while(b.air){const s=w.t-t0,u=s/Tf,ph=s*beat;b.T.elev=(18+58*cos(2*PI*ph))*D*(1-.35*u);b.w0.elev=40
  const n=Math.floor(ph+.5);if(n!==lastB){lastB=n;if(u<.95)b.ev('flap',{power:mix(1,.7,u)})}
  if(!done&&u>=kick){done=true;w.strike={by:b.i,t:w.t};strike?.(b)}
  if(u>.60)b.to({pitch:44*D,hf:.21,hh:.27},13)
  if(b.y<=.285&&b.vy<0||u>1.25)break;yield}
 if(over){b.face=null;b.turn=11}
 b.air=false;b.footGoal=null;b.A.h=b.y;b.v.h=b.vy*.85;b.feet.forEach(f=>{f.p.y=TOE;f.air=0;f.sw=null;f.plantT=w.t});b.ev('land',{power:clamp(.4+H)})
 b.vx*=.5;b.vz*=.5;b.slide=.16;b.drag=9;b.to({h:.27,pitch:30*D,hf:.27,hh:.17,spread:.55,elev:.5},15);yield*wait(b,settle*.45);b.to({spread:0,elev:-.05,...after},12);b.w0.spread=14;yield*wait(b,settle*.55);b.w0.spread=26;b.turn=9;b.acc=4;halt(b)
}
export function*struck(b,limit=2){const t=b.w.t;while(!(b.w.strike&&b.w.strike.by!==b.i&&b.w.strike.t>=t)&&b.w.t-t<limit){if(b.foe.air)b.to({h:.335,pitch:52*D,hf:.165,hh:.305,spread:.55,elev:.55,beak:.5},17);yield}}
// Driven back: wings out, sits, scrambles, recovers.
export function*reel(b,{v=1.5,sit=.6,hop=0,after=ST.low,rise=.45,yaw}={}){
 const[a,c]=b.dir();b.ev('hit',{power:clamp(v/2)});if(b.air){b.air=false;b.footGoal=null;b.A.h=b.y;b.v.h=min(b.vy,0)}
 b.vx=-a*v;b.vz=-c*v;b.slide=.24+.22*v;b.drag=3.1;b.stepRate=1.35
 b.to({h:mix(.27,.185,sit),pitch:mix(28,54,sit)*D,hf:.19,hh:.25,spread:.92,elev:.75,beak:.6,flare:.9,roll:(b.i?-1:1)*.16*sit},20);yield*wait(b,.12);b.ev('flap',{power:.8});b.to({elev:-.35},22);yield*wait(b,.13);b.to({elev:.65},24);yield*wait(b,.12);b.ev('flap',{power:.6});b.to({elev:-.2,spread:.7,beak:.2},18);yield*wait(b,max(.05,b.slide));halt(b)
 b.to({roll:0,spread:.3,elev:-.3},10);yield*wait(b,rise*.5);b.stepRate=1;b.to({...after,spread:0,elev:0,beak:0},9);yield*wait(b,rise*.5)
}
export function*shake(b){b.to({...ST.alert,h:.31,flare:1.05,tailUp:.1},12);const t=b.w.t;b.ev('ruffle',{power:.7});b.w0.roll=60;while(b.w.t-t<.62){const s=b.w.t-t;b.T.roll=.24*sin(s*2*PI*8.5)*sm(0,.08,s)*(1-sm(.35,.62,s));b.T.spread=.16*(1-sm(.3,.6,s));b.T.tilt=.35*sin(s*2*PI*8.5+1)*(1-sm(.3,.6,s));yield}b.w0.roll=14;b.to({roll:0,spread:0,tilt:0})}
export function*display(b,n=4){b.to({...ST.tall,h:.35,pitch:54*D,hf:.10,hh:.34},11);yield*wait(b,.18);b.to({spread:1},20);const t=b.w.t,f=4.6;let l=-1;while(b.w.t-t<n/f){const s=(b.w.t-t)*f;b.T.elev=(20+62*cos(2*PI*s))*D;const k=Math.floor(s+.5);if(k!==l){l=k;b.ev('flap',{power:.9,show:1})}yield}b.to({spread:0,elev:0,...ST.alert},12)}
export function*crow(b){b.face=b.yaw;b.to({...ST.tall,pitch:40*D,hf:.19,hh:.27},8);yield*wait(b,.35);b.ev('crow');b.to({pitch:52*D,hf:.125,hh:.365,lookUp:.42,flare:.55},13)
 const N=b.i?[.09,.07,.23,.04,.40,.07,1.14]:[.69,.13,.73];for(let k=0;k<N.length;k++){const last=k===N.length-1;b.to({beak:k%2?.25:last?1:.8},36);if(last)b.to({lookUp:.55,hh:.385,hf:.14,flare:.8},16);yield*wait(b,N[k])}
 b.to({beak:.15,lookUp:.1},10);yield*wait(b,.25);b.to({...ST.alert,lookUp:0,beak:0},7);yield*wait(b,.4);b.face=null}
// Slip under a leaping bird and come up behind it.
export function*under(b,far=.62){const[a,c]=b.dir(),d=b.dist();b.face=b.yaw;b.acc=22;b.vmax=2.7;b.stepRate=1.3;b.to({h:.185,pitch:-6*D,hf:.37,hh:-.05,spread:.1},26);b.gx=b.x+a*(d+far*.6);b.gz=b.z+c*(d+far*.6);yield*wait(b,.36);b.to({h:.27,pitch:12*D,hf:.33,hh:.06},14);b.vmax=1.6;yield*wait(b,.12);b.face=null;b.turn=15;b.stepRate=1.15;b.to({...ST.stalk,spread:.35,elev:.3},14);yield*wait(b,.3);b.to({spread:0,elev:0});yield*wait(b,.15);b.turn=9;b.acc=4;b.vmax=.5;b.stepRate=1}
// Chest to chest, necks crossed, both driving forward.
export function*clinch(b,t1,push){const w=b.w,o=b.i?1:-1;b.acc=20;b.vmax=1.5;b.stepRate=1.25;let k=0;while(w.t<t1){const s=w.t*2*PI*1.7+b.i*1.7,p=push(b.i,w.t+.06);b.gx=p[0];b.gz=p[1];b.to({h:.315+.018*sin(s),pitch:(44+9*sin(s+.6))*D,hf:.235+.03*sin(s*1.3),hh:.245+.05*sin(s*.8),hs:.075*o+.02*sin(s),flare:1,spread:.10+.42*pow(max(0,sin(s*.9+b.i*2)),4),elev:.1+.8*max(0,sin(s*1.8))},17);if(sin(s*.9+b.i*2)>.98&&w.t-k>.4){k=w.t;b.ev('flap',{power:.45})}yield}b.to({hs:0,spread:0,elev:0},14);b.acc=4;b.vmax=.5;b.stepRate=1}
// The measured January 2017 exchange, rotated into the ring.
export function clip(w,{t0,t1,rot,c}){
 const T=w.t,[cs,sn]=[cos(rot),sin(rot)],P=p=>V(c[0]+(p.x-.10)*cs+(p.z+.03)*sn,p.y,c[1]-(p.x-.10)*sn+(p.z+.03)*cs)
 const at=(i,t)=>{const x=clamp((t-C0)*CR,0,baked[i].length-1.001),k=x|0,u=x-k,a=baked[i][k],b=baked[i][k+1],l=(p,q)=>P(p.clone().lerp(q,u)),n=m=>mix(a[m],b[m],u);return{p:l(a.p,b.p),head:l(a.head,b.head),yaw:a.yaw+wrap(b.yaw-a.yaw)*u+rot,pitch:n('pitch'),roll:n('roll'),spread:n('spread'),elev:n('elev'),flare:n('flare'),tail:n('tail'),feet:[0,1].map(j=>({p:l(a.feet[j].p,b.feet[j].p),air:mix(a.feet[j].air,b.feet[j].air,u)}))}}
 w.b.forEach((b,i)=>{b.over=s=>{const k=sm(0,.3,w.t-T),q=at(i,t0+w.t-T),o={...s,...q};o.p=s.p.clone().lerp(q.p,k);o.head=s.head.clone().lerp(q.head,k);o.yaw=s.yaw+wrap(q.yaw-s.yaw)*k;for(const m of['pitch','roll','spread','elev','flare','tail'])o[m]=mix(s[m],q[m],k);// Stagger the two weight transfers into the measured stance.
   o.feet=q.feet.map((f,j)=>{
    const u=sm(j*.14,.16+j*.14,w.t-T),from=s.feet[j].p
    const p=from.clone().lerp(f.p,u)
    if(u>0&&u<1)p.y+=min(.035,from.distanceTo(f.p)*.35)*sin(PI*u)
    return {p,air:clamp((p.y-TOE)/.05)}
   });return o}})
 for(const[t,i,type,power]of[[35.04,1,'launch',.7],[35.06,0,'flap',.9],[35.1,1,'flap',.9],[35.2,1,'flap',.8],[35.27,0,'hit',.7],[35.36,1,'land',.7],[35.5,0,'launch',.7],[35.52,0,'flap',1],[35.68,0,'flap',.9],[35.7,1,'flap',.6],[35.84,0,'flap',.9],[35.94,0,'land',.8],[36.0,1,'flap',.6]])if(t>=t0&&t<=t1){const p=at(i,t).p;w.events.push({t:T+t-t0,i,type,power,x:p.x,y:p.y,z:p.z})}
 return{end:T+t1-t0,release(b){const q=at(b.i,t1);b.over=null;b.x=q.p.x;b.z=q.p.z;b.y=b.A.h=q.p.y;b.yaw=q.yaw;b.gx=b.x;b.gz=b.z;b.vx=b.vz=b.yv=0;for(const m of['pitch','roll','spread','elev','flare'])b.A[m]=q[m];for(const m in b.v)b.v[m]=0;b.headP.copy(q.head);b.hold=q.head.clone();b.hv.set(0,0,0);b.tail=q.tail;const[f,g]=F(b.yaw);b.A.hf=(q.head.x-b.x)*f+(q.head.z-b.z)*g;b.A.hh=q.head.y-b.y;b.feet.forEach((n,j)=>{n.p.copy(q.feet[j].p);n.p.y=TOE;n.sw=null;n.plantT=w.t})}}
}
export{D,wrap}
