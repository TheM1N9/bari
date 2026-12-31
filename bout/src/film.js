// Edit: slow motion, shots and lenses. All times are world seconds; T() converts film time to world time.
import {V,clamp,LENS,aim,rad,lens} from './solve.js'
import {HZ,sm,mix} from './sim.js'
import {build,END,EDGE,CLIP} from './fight.js'
const {sin,cos,PI,atan2,min,max,exp,tan}=Math
export const world=build(),[A,B]=world.frames,N=A.length-1
const SLOW=[[18.90,19.02,19.22,19.34,.17],[20.64,20.78,20.98,21.12,.38],[27.34,27.44,27.66,27.84,.34],[31.04,31.18,31.42,31.58,.42],[33.80,33.92,34.16,34.34,.14]]
export const speed=t=>SLOW.reduce((r,[a,b,c,d,s])=>r*mix(1,s,sm(a,b,t)*(1-sm(c,d,t))),1)
const warp=[0];for(let k=1;k<=END*1000;k++)warp.push(warp[k-1]+.001/speed((k-.5)/1000))
export const LENGTH=warp.at(-1)
export const film=t=>warp[clamp(Math.round(t*1000),0,warp.length-1)]
export const T=f=>{let a=0,b=warp.length-1;while(b-a>1){const m=a+b>>1;warp[m]<=f?a=m:b=m}return(a+clamp((f-warp[a])/(warp[b]-warp[a])))/1000}
const cp=o=>o.clone(),W=(i,t)=>{const F=i?B:A,x=clamp(t*HZ,0,N-.001),k=x|0,u=x-k;return[F[k],F[k+1],u]}
export const state=(i,t)=>{const[a,b,u]=W(i,t),l=(p,q)=>p.clone().lerp(q,u),n=k=>mix(a[k]||0,b[k]||0,u);const s={t,p:l(a.p,b.p),head:l(a.head,b.head),q:a.q.clone().slerp(b.q,u),yaw:n('yaw'),pitch:n('pitch'),roll:n('roll'),spread:n('spread'),elev:n('elev'),flare:n('flare'),tail:n('tail'),beak:n('beak'),lookUp:n('lookUp'),tilt:n('tilt'),sac:a.sac,feet:[0,1].map(j=>({p:l(a.feet[j].p,b.feet[j].p),air:mix(a.feet[j].air,b.feet[j].air,u)}))};return s}
// Camera operators do not follow every twitch.
const soft=(i,key,w)=>{const F=i?B:A,o=[],s=Math.round(w*HZ);for(let k=0;k<=N;k++){const p=V();let n=0;for(let j=-s;j<=s;j+=3){const g=1-Math.abs(j)/(s+1);p.addScaledVector(F[clamp(k+j,0,N)][key],g);n+=g}o.push(p.multiplyScalar(1/n))}return t=>{const x=clamp(t*HZ,0,N-.001),k=x|0;return o[k].clone().lerp(o[k+1],x-k)}}
const P=[soft(0,'p',.30),soft(1,'p',.30)],H=[soft(0,'head',.10),soft(1,'head',.10)],M=t=>P[0](t).add(P[1](t)).multiplyScalar(.5),E=V(EDGE[0],0,EDGE[1]),Q=V(.8,0,.6) // Q looks into the sun across the line of the fight
const polar=(c,a,r,y)=>V(c.x+r*sin(a),y,c.z+r*cos(a)),axis=t=>{const d=P[1](t).sub(P[0](t)).setY(0).normalize();return d},perp=t=>{const d=axis(t),p=V(-d.z,0,d.x);return p.dot(Q)<0?p.negate():p}
const add=(a,b,k)=>a.clone().addScaledVector(b,k),hy=(v,y)=>v.clone().setY(y),lp=(a,b,u)=>a.clone().lerp(b,u),e=u=>u*u*(3-2*u)
const S=(from,f,o={})=>({from,f,...o})
export const SHOTS=[
S(0,(t,u)=>({p:lp(V(1.05,.13,3.35),V(.55,.34,2.55),e(u)),l:lp(V(.05,.62,-.5),V(.12,.40,-.1),e(u)),fov:40,ap:.0022,focus:M(t)})),
S(1.55,(t,u)=>({p:lp(V(.18,.20,.72),V(.30,.17,.60),u),l:lp(V(1.0,.50,-.24),V(.99,.55,-.24),e(u)),fov:33,ap:.005,focus:H[1](t)})),
S(3.42,(t,u)=>({p:lp(V(-.02,.40,.92),V(-.10,.36,.84),u),l:add(H[0](3.6),V(-.10,-.05,0),1),fov:19,ap:.006,focus:H[0](t)})),
S(4.62,(t,u)=>({p:polar(M(t),mix(1.15,.35,u),2.15,mix(.42,.24,u)),l:hy(M(t),.30),fov:36,ap:.003,focus:P[0](t)})),
S(7.05,(t,u)=>{const p=P[0](t),d=axis(t),o=V(-d.z,0,d.x).multiplyScalar(d.x*Q.z-d.z*Q.x>0?-1:1);return{p:add(add(p,o,.72),d,.34).setY(.08),l:add(p,d,.03).setY(.125),fov:31,ap:.006,focus:hy(p,.1),hand:1.2}}),
S(8.05,(t,u)=>({p:polar(V(),mix(1.1,1.5,u),mix(1.45,1.3,u),mix(1.75,1.5,u)),l:hy(M(t),.12),fov:41,ap:.002,focus:M(t)})),
S(9.55,(t,u)=>({p:add(M(t),perp(t),mix(2.35,2.05,u)).setY(.29),l:hy(M(t),.285),fov:27,ap:.007,focus:H[0](t),hand:.6})),
S(11.05,(t,u)=>{const d=axis(t),q=perp(t);return{p:add(add(P[0](t),d,-.30),q,.34).setY(.50),l:add(H[1](t),d,-.05),fov:30,ap:.008,focus:H[1](t)}}),
S(12.02,(t,u)=>({p:add(M(t),perp(t),1.15).setY(.33),l:M(t).setY(.315),fov:mix(31,26,u),ap:.008,focus:H[0](t),hand:.6})),
S(12.92,(t)=>({source:CLIP[1]+t-CLIP[0],ap:.0016,focus:M(t)}),{measured:true}),
S(15.98,(t,u)=>({p:polar(M(t),mix(.55,1.15,u),1.65,mix(.16,.22,u)),l:hy(M(t),.25),fov:35,ap:.005,focus:P[0](t)})),
S(17.45,(t,u)=>{const d=axis(t),q=perp(t);return{p:add(add(P[1](t),d,.30),q,.80).setY(.27),l:lp(H[0](t),H[1](t),.40).setY(.31),fov:36,ap:.007,focus:H[0](t)}}),
S(18.52,(t,u)=>{const a=atan2(perp(18.8).x,perp(18.8).z);return{p:polar(M(19),a+mix(.62,-1.05,u),mix(1.72,1.42,e(u)),mix(.30,.20,e(u))),l:hy(M(19),mix(.30,.52,sm(.05,.4,u)*(1-.6*sm(.8,1,u)))),fov:44,ap:.0035,focus:M(19).setY(.4),hand:.5}}),
S(19.62,(t,u)=>{const d=axis(t),q=perp(t);return{p:add(add(P[0](t),d,-.40),q,.62).setY(.33),l:lp(H[1](t),H[0](t),.30).setY(.31),fov:36,ap:.007,focus:H[1](t)}}),
S(20.42,(t,u)=>({p:add(M(20.8),perp(20.4),1.95).add(V(0,.17,0)).setY(.17),l:lp(M(20.5),M(21.2),e(u)).setY(mix(.33,.40,sin(PI*u))),fov:42,ap:.003,focus:M(t)})),
S(21.52,(t,u)=>({p:polar(M(t),mix(1.2,2.6,u),mix(1.95,1.15,sm(0,.45,u)),.42),l:hy(M(t),.36),fov:36,ap:.0045,focus:M(t).setY(.4),hand:2.2})),
S(23.35,(t,u)=>({p:polar(M(t),mix(2.2,1.5,u),.85,1.55),l:hy(M(t),.2),fov:40,ap:.003,focus:M(t).setY(.4),hand:1.2})),
S(24.35,(t,u)=>({p:add(E.clone().multiplyScalar(2.42),Q,.62).setY(.11),l:M(t).setY(.27),fov:35,ap:.0055,focus:P[0](t),hand:1})),
S(25.52,(t,u)=>({p:add(add(M(t),Q,1.78),E,-.15).setY(.24),l:add(M(t),E,.05).setY(.33),fov:37,ap:.0035,focus:P[1](t),hand:1.6})),
S(27.16,(t,u)=>{const c=lp(P[0](t),P[1](t),.5);return{p:add(add(c,Q,1.25),E,mix(.75,.35,u)).setY(.15),l:hy(c,.36),fov:40,ap:.004,focus:P[1](t).setY(.4),hand:1}}),
S(28.22,(t,u)=>({p:add(add(E.clone().multiplyScalar(2.02),Q,mix(.78,.70,u)),E,.18).setY(.085),l:add(P[0](t),E,.10).setY(.145),fov:33,ap:.006,focus:P[0](t).setY(.15)})),
S(29.02,(t,u)=>{const p=P[0](t);return{p:add(add(p,Q,.98),E,-.42).setY(.27),l:p.setY(.36),fov:34,ap:.006,focus:H[0](t)}}),
S(30.02,(t,u)=>({p:add(M(t),Q,1.55).setY(.27),l:M(t).setY(.28),fov:mix(33,30,u),ap:.007,focus:H[0](t),hand:.7})),
S(30.94,(t,u)=>({p:add(add(M(31.2),Q,1.95),E,mix(-.3,.1,u)).setY(.13),l:lp(M(31),add(M(31),E,.32),e(u)).setY(mix(.32,.42,sin(PI*u))),fov:42,ap:.003,focus:M(t)})),
S(31.98,(t,u)=>({p:add(add(M(t),Q,1.45),E,-.25).setY(.26),l:M(t).setY(.33),fov:37,ap:.0045,focus:P[1](t),hand:2})),
S(33.42,(t,u)=>{const c=lp(P[0](33.9),P[1](33.9),.55),a=atan2(Q.x,Q.z);return{p:polar(c,a+mix(-.55,.80,e(u)),mix(1.7,1.38,e(u)),mix(.22,.13,e(u))),l:hy(c,mix(.32,.49,sm(.05,.4,u)*(1-.55*sm(.82,1,u)))),fov:41,ap:.0035,focus:c.clone().setY(.4),hand:.5}}),
S(34.36,(t,u)=>({p:add(add(E.clone().multiplyScalar(2.05),Q,1.02),E,mix(.55,.72,u)).setY(.10),l:lp(add(E.clone(),E,1.18),P[1](t),.72).setY(.20),fov:40,ap:.004,focus:P[1](t),hand:1.6})),
S(35.60,(t,u)=>({p:add(add(P[0](t),E,-.52),Q,.50).setY(.40),l:lp(P[1](t),P[0](t),.12).setY(.31),fov:35,ap:.0065,focus:P[1](t)})),
S(36.95,(t,u)=>{const p=P[0](37.4);return{p:add(add(p,V(.80,0,.60),mix(1.12,1.02,u)),V(.6,0,-.8),.16).setY(.13),l:hy(p,mix(.43,.49,u)),fov:46,ap:.004,focus:p.setY(.35)}}),
S(38.38,(t,u)=>{const p=P[0](39);return{p:add(p,V(.80,0,.60).applyAxisAngle(V(0,1,0),mix(-.25,.12,u)),mix(.92,2.05,e(sm(.35,1,u)))).setY(mix(.26,.46,sm(.35,1,u))),l:hy(p,mix(.565,.46,sm(.35,1,u))),fov:mix(38,37,sm(.3,1,u)),ap:.0042,focus:H[0](t)}})]
SHOTS.forEach((s,i)=>{s.to=SHOTS[i+1]?.from??END;s.a=film(s.from);s.b=film(s.to)})
const probe=lens(),wob=(t,k)=>sin(t*1.7+k)*.5+sin(t*3.1+k*2.3)*.3+sin(t*6.7+k*1.9)*.12
export function shoot(cam,f,aspect){
 const t=T(f),s=SHOTS.filter(s=>s.a<=f+1e-6).at(-1),u=clamp((f-s.a)/(s.b-s.a)),c=s.f(t,u)
 cam.aspect=aspect;cam.up.set(0,1,0)
 if(c.source){ // the camera solved from the footage, turned with the exchange
  aim(probe,c.source);const r=world.clipRot,k=world.clipC,q=probe.position,Y=V(0,1,0)
  cam.position.copy(V(q.x-.10,q.y,q.z+.03).applyAxisAngle(Y,r)).add(V(k[0],0,k[1]));cam.quaternion.copy(probe.quaternion);cam.quaternion.premultiply(new cam.quaternion.constructor().setFromAxisAngle(Y,r));cam.fov=LENS.fov*.94
 }else{const h=(c.hand??.8)*.0042;cam.position.copy(c.p).add(V(wob(f,1)*h,wob(f,4)*h,wob(f,7)*h));cam.position.y=max(.05,cam.position.y);cam.lookAt(c.l.clone().add(V(wob(f,2)*h*1.6,wob(f,5)*h*1.6,wob(f,9)*h*1.6)));cam.fov=c.fov}
 // Impacts nudge the operator.
 let k=0;for(const e of world.events)if((e.type==='hit'||e.type==='land')&&t>=e.t&&t<e.t+.4)k+=(e.type==='hit'?1:.5)*e.power*exp(-(t-e.t)*11)*sin((t-e.t)*62);cam.rotateX(k*.0042);cam.rotateZ(k*.0030)
 // Keep the full horizontal composition when the screen gets narrower.
 if(aspect<16/9)cam.fov=2*Math.atan(tan(cam.fov*rad/2)*(16/9)/aspect)/rad
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 return{t,shot:s,index:SHOTS.indexOf(s),focus:c.focus,ap:c.ap}
}
