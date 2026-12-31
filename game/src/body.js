// Solid bodies. Each bird is a trunk, a curved neck, a head and a beak, with rounded collision surfaces.
// Strikes use the same surfaces, so what blocks a bird is also what gets hit.
import {V,clamp} from './solve.js'
const {sin,cos,hypot,max,min,sqrt,abs}=Math
const X=V(1,0,0),Y=V(0,1,0)
export const axes=b=>{const q=b.q();return{f:X.clone().applyQuaternion(q),u:Y.clone().applyQuaternion(q),s:V(0,0,1).applyQuaternion(q)}}
// Capsules from p to q. h0 and h1 say how much each end follows the head instead of the trunk.
export function shape(b){
 const {f,u}=axes(b),c=V(b.x,b.y,b.z),H=b.headP,flat=V(cos(b.yaw),0,-sin(b.yaw)),look=b.foe.headP.clone().sub(H).normalize().lerp(flat,b.A.lookUp>.05?.95:.22).normalize();look.y=clamp(look.y,-.5,.35)+(b.A.lookUp||0)*1.25;look.normalize()
 const A=c.clone().addScaledVector(f,.128).addScaledVector(u,.040),D=H.clone().addScaledVector(look,-.022),L=A.distanceTo(D),B=A.clone().addScaledVector(f,L*.40).addScaledVector(u,L*.12),C=D.clone().addScaledVector(look,-L*.34);C.y-=L*.10
 const at=t=>{const k=1-t;return A.clone().multiplyScalar(k*k*k).addScaledVector(B,3*k*k*t).addScaledVector(C,3*k*t*t).addScaledVector(D,t*t*t)},n1=at(.36),n2=at(.70),w=clamp(b.A.flare)*(1-(b.press||0)),t=c.clone().addScaledVector(u,.010)
 return[{k:'trunk',p:t.clone().addScaledVector(f,-.105),q:t.clone().addScaledVector(f,.080),r0:.082,r1:.098,h0:0,h1:0},
  {k:'neck',p:A,q:n1,r0:.058+.014*w,r1:.050+.018*w,h0:0,h1:.36},{k:'neck',p:n1,q:n2,r0:.050+.018*w,r1:.040+.014*w,h0:.36,h1:.70},{k:'neck',p:n2,q:D,r0:.040+.014*w,r1:.034,h0:.70,h1:1},
  {k:'head',p:H.clone(),q:H.clone().addScaledVector(look,.052),r0:.036,r1:.014,h0:1,h1:1}]
}
// Distance from a point to the surface. Negative is inside.
export const outside=(S,p)=>{let g=9;for(const c of S){const d=c.q.clone().sub(c.p),t=clamp(p.clone().sub(c.p).dot(d)/(d.lengthSq()||1));g=min(g,p.distanceTo(d.multiplyScalar(t).add(c.p))-c.r0-(c.r1-c.r0)*t)}return g}
export const skin=(b,p)=>outside(shape(b),p)
const d1=V(),d2=V(),r=V()
function closest(A,B){ // nearest points of two segments, allowing for their taper
 d1.copy(A.q).sub(A.p);d2.copy(B.q).sub(B.p);r.copy(A.p).sub(B.p);const a=d1.lengthSq(),e=d2.lengthSq(),f=d2.dot(r),c=d1.dot(r),b=d1.dot(d2),den=a*e-b*b;let s=den>1e-9?clamp((b*f-c*e)/den):.5,t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a)}else if(t>1){t=1;s=clamp((b-c)/a)}
 let best=null;for(const x of[s,clamp(s+.12),clamp(s-.12)]){const p=A.p.clone().addScaledVector(d1,x),y=clamp(p.clone().sub(B.p).dot(d2)/e),q=B.p.clone().addScaledVector(d2,y),n=q.sub(p),D=n.length(),h=A.r0+(A.r1-A.r0)*x+B.r0+(B.r1-B.r0)*y-D;if(!best||h>best.h)best={h,n,D,s:x,t:y}}return best
}
const WB=1,WH=6
// Find the deepest contact, push both birds out along it, repeat. Heads give way before bodies do.
export function solve(w){
 const[a,b]=w.b;w.contact=0;for(const o of w.b){o.pressed=o.bump=false;o.press??=0}if(hypot(a.x-b.x,a.z-b.z)>1.25)return
 for(let it=0;it<10;it++){
  const A=shape(a),B=shape(b);let m=null;for(const i of A)for(const j of B){const c=closest(i,j);if(c.h>1e-4&&(!m||c.h>m.h)){m=c;m.i=i;m.j=j}}
  if(!m)break;w.contact=max(w.contact,m.h);if(m.i.k==='trunk'||m.i.h1<.5)a.bump=true;if(m.j.k==='trunk'||m.j.h1<.5)b.bump=true
  if(m.i.k==='neck')a.pressed=true;if(m.j.k==='neck')b.pressed=true
  let n=m.n;if(m.D<1e-3){const[x,z]=a.dir();n=V(-z,0,x)}else n.multiplyScalar(1/m.D)
  const ha=m.i.h0+(m.i.h1-m.i.h0)*m.s,hb=m.j.h0+(m.j.h1-m.j.h0)*m.t,part=(o,h)=>{const y=o.air?n.y:0;return{o,h,y,g:WB*(n.x*n.x+n.z*n.z+y*n.y)+WH*h*h}},P=part(a,ha),Q=part(b,hb);let sum=P.g+Q.g
  if(sum<.12){const[x,z]=a.dir();n=V(x,.0,z);P.g=Q.g=WB;P.y=Q.y=0;sum=2} // stacked straight up: slide apart
  const l=(m.h+2e-4)/sum
  for(const[e,s]of[[P,-1],[Q,1]]){const o=e.o,dx=s*WB*l*n.x,dy=s*WB*l*e.y,dz=s*WB*l*n.z,k=s*WH*l*e.h;o.x+=dx;o.y+=dy;o.z+=dz;o.headP.x+=dx+k*n.x;o.headP.y+=dy+k*n.y;o.headP.z+=dz+k*n.z
   // Stop moving into the contact.
   const v=(o.vx*n.x+o.vz*n.z)*s;if(v<0){o.vx-=s*v*n.x;o.vz-=s*v*n.z}if(o.air&&s*e.y*o.vy<0)o.vy*=.9;const hv=o.hv.dot(n)*s;if(hv<0&&e.h>.2)o.hv.addScaledVector(n,-s*hv)
   const c=V(o.x,o.y+.04,o.z),d=o.headP.clone().sub(c),L=d.length();if(L>.52)o.headP.copy(c.addScaledVector(d,.52/L));o.headP.y=max(.045,o.headP.y)}
 }
}
// A raised foot meets things with its sole and toes. In the air it hangs off the leg, on contact it lies flat.
export function footPoints(b,f){const u=f.un||V(0,1,0),t=f.td||V(cos(b.yaw),0,-sin(b.yaw)),z=t.clone().cross(u),at=(x,y,r)=>[f.p.clone().addScaledVector(t,x).addScaledVector(z,y),r];return[at(0,0,.014),at(.040,0,.010),at(.074,0,.008),at(.048,.027,.008),at(.048,-.027,.008),at(-.024,0,.008)]}
function hang(b,f){const u=V(b.x,b.y-.03,b.z).sub(f.p).normalize(),t=V(cos(b.yaw),0,-sin(b.yaw));t.addScaledVector(u,-u.dot(t));if(t.length()<.5)t.set(0,1,0).addScaledVector(u,-u.y);return[t.normalize(),u]}
// A bird's own parts are solid to each other as well.
function own(b){
 let S=shape(b);const T=[S[0]]
 // A neck has bones: it cannot be squashed short or doubled back over the shoulders.
 {const A=S[1].p,f=axes(b).f,d=b.headP.clone().sub(A);let l=d.length();const c=d.dot(f);if(c<.42*l){d.addScaledVector(f,.42*l-c);l=d.length()}if(l<.150)d.setLength(.150);b.headP.copy(A).add(d);b.headP.y=max(.045,b.headP.y)}
 // The head cannot sink into the chest.
 for(let k=0;k<3;k++){const g=outside(T,b.headP)-.046;if(g>=0)break;const G=grad(T,b.headP);b.headP.addScaledVector(G,-g);const v=b.hv.dot(G);if(v<0)b.hv.addScaledVector(G,-v)}
 // A tucked foot stays below the belly and off the neck.
 S=shape(b);const body=S.slice(0,4)
 for(const f of b.feet)if(f.air>.05)for(let k=0;k<3;k++){const g=outside(body,f.p)-.034;if(g>=0)break;const G=grad(body,f.p);if(G.y>-.2)G.y=-.2;f.p.addScaledVector(G.normalize(),-g);f.p.y=max(.012,f.p.y)}
 // Feet and shanks do not cross. The foot that is moving goes round.
 const[p,q]=b.feet,[x,z]=[sin(b.yaw),cos(b.yaw)],ax=p.p.x-q.p.x,az=p.p.z-q.p.z,side=ax*x+az*z,fore=abs(ax*cos(b.yaw)-az*sin(b.yaw)),want=.062-.03*clamp((fore-.09)/.05)-.03*clamp((abs(p.p.y-q.p.y)-.05)/.06)
 if(side<want){const m=o=>o.sw||o.air>.03||b.air?1:.0,a=m(p),c=m(q),t=a+c;if(t>0){const e=want-side;p.p.x+=x*e*a/t;p.p.z+=z*e*a/t;q.p.x-=x*e*c/t;q.p.z-=z*e*c/t;for(const[o,s]of[[p,1],[q,-1]])if(o.sw){o.sw.to.x+=x*e*s*.5;o.sw.to.z+=z*e*s*.5}}}
}
const grad=(S,p)=>{const e=.004,o=outside(S,p),G=V(outside(S,p.clone().add(V(e,0,0)))-o,outside(S,p.clone().add(V(0,e,0)))-o,outside(S,p.clone().add(V(0,0,e)))-o);return G.lengthSq()<1e-12?G.set(0,-1,0):G.normalize()}
// Raised feet stop at the rival's surface, spread wings fold against it.
export function limbs(w,dt){
 for(const b of w.b)own(b)
 // Raised neck feathers flatten where something leans on them.
 for(const b of w.b)b.press+=((b.pressed?.75:0)-b.press)*(1-Math.exp(-dt*(b.pressed?14:5)))
 for(const b of w.b){const S=shape(b.foe),near=b.dist()<1.15,[a,c]=b.dir()
  for(const f of b.feet){const[t0,u0]=hang(b,f);f.td??=t0.clone();f.un??=u0.clone();const k0=1-Math.exp(-dt*45);let hitN=null;const turn=(t,u)=>{f.un.lerp(u,k0*(hitN?2:1)).normalize();f.td.lerp(t,k0*(hitN?2:1));f.td.addScaledVector(f.un,-f.td.dot(f.un)).normalize()}
   if(!near||f.air<.05){turn(t0,u0);continue}
   for(let k=0;k<4;k++){let g=9,at=null;for(const[p,r]of footPoints(b,f)){const h=outside(S,p)-r;if(h<g){g=h;at=p}}if(g>=0)break
    const e=.004,o=outside(S,at),G=V(outside(S,at.clone().add(V(e,0,0)))-o,outside(S,at.clone().add(V(0,e,0)))-o,outside(S,at.clone().add(V(0,0,e)))-o);if(G.lengthSq()<1e-12)G.set(-a,.2,-c);hitN=G.normalize();f.p.addScaledVector(G,-g);f.p.y=max(.012,f.p.y)}
   // The shin above a raised foot is solid too. Test it where it would sink deepest and carry the foot along.
   for(const u of[.22,.40]){const m=f.p.clone().lerp(V(b.x,b.y-.03,b.z),u),g=outside(S,m)-.012;if(g<-.006){const G=grad(S,m);f.p.addScaledVector(G,min(.05,-g/(1-u)));f.p.y=max(.012,f.p.y)}}
   const S2=near?outside(S,f.p):9;if(!hitN&&S2<.05){const e=.004,o=S2;hitN=V(outside(S,f.p.clone().add(V(e,0,0)))-o,outside(S,f.p.clone().add(V(0,e,0)))-o,outside(S,f.p.clone().add(V(0,0,e)))-o).normalize()}
   if(hitN)turn(t0.clone().addScaledVector(hitN,-t0.dot(hitN)),hitN);else turn(t0,u0)}
  const{f:F,u:U,s:Z}=axes(b);b.room??=[1,1];[1,-1].forEach((s,i)=>{let lim=1;const side=clamp(b.A.ws*s),open=max(b.A.spread,side);if(near&&open>.12){const e=b.A.elev*b.A.spread*(1-side)+b.A.we*side,o=V(b.x,b.y,b.z).addScaledVector(F,.045).addScaledVector(U,.036).addScaledVector(Z,s*.06)
    for(let r=.08;r<=.40;r+=.04){const p=o.clone().addScaledVector(Z,s*r*cos(e)).addScaledVector(U,r*sin(e));let g=outside(S,p);g=min(g,outside(S,p.addScaledVector(F,-.09)));if(g<.012){lim=clamp((r-.10)/.32,.06,1);break}}}
   b.room[i]+=(lim-b.room[i])*(lim<b.room[i]?1-Math.exp(-dt*70):1-Math.exp(-dt*12))})}
}
