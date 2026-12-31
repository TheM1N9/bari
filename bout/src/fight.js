// The bout. Times are seconds of world time, before slow motion.
import {World,ST,D,until,wait,stare,feint,flinch,leap,reel,shake,display,crow,under,clinch,clip,struck,halt,sm,mix} from './sim.js'
import {V} from './solve.js'
const {sin,cos,PI,atan2,hypot}=Math
export const RING=2.02,EDGE=[.6,-.8] // the side of the ring where it is decided
export const END=42.8
const dot=(b,e=EDGE)=>b.x*e[0]+b.z*e[1]
// Both birds ride opposite ends of a slowly turning line.
const orbit=(w,t0,t1,sweep,r1,c1=[0,0])=>{
 const[a,b]=w.b,c=[(a.x+b.x)/2,(a.z+b.z)/2],th=atan2(-(a.z-b.z),a.x-b.x),r0=hypot(a.x-b.x,a.z-b.z)/2
 return(i,t)=>{const u=sm(t0,t1,t),q=mix(sm(t0,t1,t),Math.min(1,Math.max(0,(t-t0)/(t1-t0))),.6),h=th+sweep*q,r=mix(r0,r1,u),s=i?-1:1;return[mix(c[0],c1[0],u)+s*r*cos(h),mix(c[1],c1[1],u)-s*r*sin(h)]}
}
const share=(w,k,f)=>(w.sh??={})[k]??=f()
function*circle(b,key,t1,sweep,r1,c1,st=ST.stalk){const w=b.w,t0=w.t,o=share(w,key,()=>orbit(w,t0,t1,sweep,r1,c1));b.acc=7;b.turn=9;b.stepRate=1.1
 while(w.t<t1){const[x,z]=o(b.i,w.t+.10);b.gx=x;b.gz=z;b.vmax=1.5;const s=sin(w.t*2.6+b.i*2.2);b.to({...st,hh:st.hh+.035*s,pitch:st.pitch+.04*s});yield}b.stepRate=1;b.vmax=.5;b.acc=4;halt(b)}
const CLIP=[12.4,32.8,36.44]
function*exchange(b){const w=b.w,k=share(w,'clip',()=>{const[p,r]=w.b,th=atan2(-(p.z-r.z),p.x-r.x);w.clipRot=th-197.5*D;w.clipC=[(p.x+r.x)/2,(p.z+r.z)/2];return clip(w,{t0:CLIP[1],t1:CLIP[2],rot:w.clipRot,c:w.clipC})});yield*until(b,k.end);k.release(b)}
const mid=(b,k)=>()=>{const f=b.foe,x=(b.x+f.x)/2,z=(b.z+f.z)/2,[a,c]=b.dir();return[x-a*k,z-c*k]}
const past=(b,k)=>()=>{const[a,c]=b.dir();return[b.foe.x+a*k,b.foe.z+c*k]}
const at=(b,k)=>()=>{const[a,c]=b.dir();return[b.foe.x-a*k,b.foe.z-c*k]}
const bounce=v=>b=>{const[a,c]=b.dir();b.vx=-a*v;b.vz=-c*v;b.vy*=.6;b.ev('hit',{power:.9})}

// The locked pair wheels round and ends with the pale bird backed towards the edge.
const wheel=w=>share(w,'wheel',()=>{const[a,b]=w.b,c=[(a.x+b.x)/2,(a.z+b.z)/2],h0=atan2(-(a.z-b.z),a.x-b.x),r0=hypot(a.x-b.x,a.z-b.z)/2;let d=atan2(-EDGE[1],EDGE[0])-h0;d=atan2(sin(d),cos(d));d-=2*PI;const t0=w.t
 return(i,t)=>{const u=sm(t0+.2,25.2,t),v=mix(u,Math.min(1,Math.max(0,(t-t0)/(25.2-t0))),.5),h=h0+d*v,k=sm(t0+1.2,25.2,t),R=mix(r0,.155,sm(t0,t0+.42,t)),s=i?-1:1;return[mix(c[0],EDGE[0]*.58,k)+s*R*cos(h),mix(c[1],EDGE[1]*.58,k)-s*R*sin(h)]}})

function*pale(b){const w=b.w
 b.to(ST.walk);b.vmax=.42;b.gx=-.82;b.gz=.22;yield*until(b,2.7,()=>{if(b.w.t>2.2)b.to(ST.alert)})
 yield*until(b,3.5);b.to({tilt:.32},9);yield*until(b,4.0);b.to({tilt:0});b.to(ST.stalk,6);yield*until(b,4.5)
 yield*circle(b,'c1',9.7,-292*D,.50)
 yield*stare(b,10.55,0,1,.98);yield*wait(b,.07);yield*flinch(b);yield*stare(b,11.45,1,1,.98);yield*feint(b);yield*stare(b,CLIP[0],2,1,.98)
 yield*exchange(b)
 b.to(ST.stalk,6);yield*wait(b,.5);yield*circle(b,'c2',18.7,-74*D,.56)
 yield*leap(b,{H:.44,land:mid(b,.20),kick:.47,strike:bounce(.95),aim:()=>V((b.x+b.foe.x)/2,b.y+.02,(b.z+b.foe.z)/2)})
 yield*stare(b,20.62,0,.5);yield*under(b,.45);yield*until(b,21.75)
 yield*clinch(b,25.3,wheel(w))
 yield*reel(b,{v:.75,sit:.2,rise:.3,after:ST.stalk})
 yield*struck(b);yield*reel(b,{v:.95,sit:.45,rise:.4,after:ST.stalk})
 yield*struck(b);yield*reel(b,{v:1.55,sit:1,rise:.9,after:{h:.21,pitch:16*D,hf:.27,hh:.10,flare:.5}})
 b.to({h:.20,pitch:14*D,hf:.26,hh:.12,flare:.35},6);yield*until(b,29.15)
 b.to(ST.alert,6);yield*wait(b,.35);yield*shake(b);b.to(ST.low,8);b.vmax=.4;b.gx=EDGE[0]*1.38;b.gz=EDGE[1]*1.38;yield*stare(b,30.98,0)
 yield*under(b,.55);yield*until(b,32.0)
 yield*leap(b,{H:.33,land:at(b,.62),kick:.45,settle:.3,after:ST.stalk});yield*stare(b,33.55,2,.6,.98)
 yield*leap(b,{H:.45,land:at(b,.40),kick:.47,settle:.5,after:ST.stalk})
 yield*stare(b,35.2,0,.3);b.to({...ST.alert,flare:.8},5);yield*until(b,36.3)
 b.face=b.i?0:Math.atan2(-.35,.94);b.turn=5;yield*wait(b,.5);yield*display(b,5);yield*wait(b,.25);yield*crow(b);b.face=b.yaw;for(;;)yield}

function*red(b){const w=b.w
 b.to(ST.walk);b.vmax=.40;b.gx=1.02;b.gz=-.26;yield*until(b,1.15);yield*crow(b);b.to(ST.stalk,6);yield*until(b,4.5)
 yield*circle(b,'c1',9.7,-292*D,.50)
 yield*stare(b,10.45,PI,1,.98);yield*feint(b);yield*stare(b,11.52,0,1,.98);yield*flinch(b,.10);yield*stare(b,CLIP[0],PI,1,.98)
 yield*exchange(b)
 b.to(ST.stalk,6);yield*wait(b,.5);yield*circle(b,'c2',18.7,-74*D,.56)
 yield*wait(b,.03);yield*leap(b,{H:.46,land:mid(b,.20),kick:.45,strike:bounce(.95),aim:()=>V((b.x+b.foe.x)/2,b.y+.02,(b.z+b.foe.z)/2)})
 yield*until(b,20.45);yield*leap(b,{H:.56,land:past(b,.62),kick:.36,over:true,settle:.3});yield*until(b,21.75)
 yield*clinch(b,25.3,wheel(w))
 b.to(ST.stalk,10);b.acc=9;b.vmax=1.1;yield*until(b,25.85,()=>{[b.gx,b.gz]=at(b,.72)()})
 yield*leap(b,{H:.36,land:at(b,.40),kick:.45,settle:.28});b.acc=9;b.vmax=1.2;yield*until(b,27.1,()=>{b.to(ST.stalk);[b.gx,b.gz]=at(b,.70)()})
 yield*leap(b,{H:.44,land:at(b,.44),kick:.46,settle:.4,after:ST.stalk})
 b.to({...ST.alert,flare:1},6);yield*until(b,28.6);b.to({tilt:-.3},9);yield*until(b,29.1);b.to({tilt:0});b.to(ST.stalk,6);b.vmax=.35;yield*until(b,30.0,()=>{[b.gx,b.gz]=at(b,.98)()});halt(b);yield*stare(b,30.85,PI,1,.98)
 yield*leap(b,{H:.56,land:past(b,.50),kick:.36,over:true,settle:.36,after:{...ST.stalk,flare:1}})
 yield*struck(b);yield*reel(b,{v:.62,sit:.3,rise:.3,after:ST.low})
 yield*feint(b,.07)
 yield*struck(b);yield*reel(b,{v:2.15,sit:1,rise:.9,after:{h:.24,pitch:20*D,hf:.24,hh:.14,flare:.3}})
 yield*wait(b,.25);b.to({...ST.alert,flare:.1},6);yield*wait(b,.35);yield*shake(b)
 const o=Math.atan2(-EDGE[1],EDGE[0]);b.face=o-.9;b.turn=5;b.to({...ST.walk,hh:.17},5);yield*wait(b,.35);b.vmax=.42;b.gx=b.x+cos(o-.9)*3;b.gz=b.z-sin(o-.9)*3;for(;;)yield}
export const build=()=>new World().run([pale,red],END)
export{dot,CLIP}
