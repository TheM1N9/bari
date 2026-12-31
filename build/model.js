// SI units. The stance controller prescribes stepping, while flight, collisions
// and the landing suspension are integrated at fixed intervals.
export const rate=240, duration=3.2
export const clamp=x=>Math.min(1,Math.max(0,x))
export function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const h=1/rate, {sin,cos,PI,exp,hypot}=Math
export function stroke(t){return Math.cos(2*PI*4.5*(t+.025))}
export function colliders(b){
 let q=smooth(.032,.156,b.age)*(1-smooth(.32,.45,b.age))
 return [[b.x+b.s*.045,b.y+.004,b.z,.14],[b.x+b.s*(.03+.147*q),b.y-.15+.104*q,b.z,.067]]
}
export function trial(speed=2.7,grip=.58,lag=.045){
 const bodies=[1,-1].map((s,i)=>({s,i,m:i?3:2.8,launch:Math.round((1.15+i*lag)*rate),land:null,u:0,v:0,w:0,tilt:0,spin:0}))
 const frames=[]
 let contact=null,impulse=0
 for(let k=0;k<=duration*rate;k++){
  let t=k*h
  for(const b of bodies){
   const {i,s}=b,age=b.age=(k-b.launch)*h,clock=t-i*.077
   if(k<=b.launch){
    const advance=smooth(.13,.73,clock),crouch=smooth(-.26,-.08,age),push=clamp(1+age/.08)
    b.rise=speed*(1-.06*i)*.04;b.x=s*(-.537+.131*advance+.0404*push*push)
    b.z=s*(.078-.056*advance-.006*push*push)
    b.y=.325+.008*sin(4*PI*advance)-.089*crouch+speed*(1-.06*i)*.04*push*push
    b.u=s*1.01*push;b.w=-s*.15*push;b.v=speed*(1-.06*i)*push
    b.tilt=-.08*crouch+.33*push*push;b.spin=2.4*push
   }else if(b.land===null){
    const flap=Math.max(0,sin(2*PI*4.5*(age+.025)))
    b.v+=h*(-9.81+1.65*flap-.14*b.v*Math.abs(b.v))
    b.u*=exp(-.18*h);b.w*=exp(-.22*h)
    b.x+=b.u*h;b.y+=b.v*h;b.z+=b.w*h
    if(b.y<=.330&&b.v<0){
     b.land=k;b.y=.330;b.hit=-b.v;b.slide=0;b.sway=0;b.spin-=b.hit*.8
    }
   }else{
    const time=(k-b.land)*h
    // Vertical spring and dashpot, limited to compressive ground reaction.
    const normal=Math.max(0,9.81+650*(.325-b.y)-34*b.v)
    b.v+=h*(normal-9.81);b.y+=b.v*h
    const speed=hypot(b.u,b.w),f=speed?Math.max(0,1-grip*normal*h/speed):0
    b.u*=f;b.w*=f;b.slide+=b.u*h;b.sway+=b.w*h
    b.x+=b.u*h;b.z+=b.w*h
    const delta=smooth(.12,.73,time)-smooth(.12,.73,time-h)
    b.x-=s*.090*delta;b.z+=s*.064*delta
    if(time>1){b.y=.325;b.v=0}
   }
   if(age>0){
    const target=b.land===null?.54-.63*smooth(.24,.5,age):-.24*(1-smooth(0,.36,(k-b.land)*h))
    b.spin+=((target-b.tilt)*142-17*b.spin)*h;b.tilt+=h*b.spin
   }
  }
  const [a,b]=bodies
  if(!a.land&&!b.land&&b.age>0){
   const A=colliders(a),B=colliders(b)
   for(const [j,l] of [[1,1],[0,0],[0,1],[1,0]]){
    let x=B[l][0]-A[j][0],y=B[l][1]-A[j][1],z=B[l][2]-A[j][2];if(j===1&&l===1)y=Math.sign(y)*Math.max(0,Math.abs(y)-.16);let d=hypot(x,y,z),over=A[j][3]+B[l][3]-d
    if(over<=0)continue
    x/=d;y/=d;z/=d
    const closing=(a.u-b.u)*x+(a.v-b.v)*y+(a.w-b.w)*z
    const sum=1/a.m+1/b.m,J=Math.max(0,closing)*1.42/sum
    if(J>0){contact??=k;impulse+=J}
    for(const p of bodies){
     const f=-p.s/p.m
     p.x+=x*f*over/sum;p.y+=y*f*over/sum;p.z+=z*f*over/sum
     p.u+=f*J*x;p.v+=f*J*y;p.w+=f*J*z
     p.spin+=J*.24
    }
    break
   }
  }
  frames.push({birds:bodies.map(b=>({...b})),contact,impulse})
 }
 // Constraint for the visible near-side toe pads, centred on the
 // contact solver's first impulse. Blend in and release over a short window.
 if(contact!==null){
  const [a,b]=frames[contact].birds
  const target=[(a.x+b.x)/2,(a.y+b.y)/2-.105,(a.z+b.z)/2+.052]
  for(let k=contact-20;k<=contact+14;k++){
   for(const q of frames[k].birds){
    q.toeMix=smooth(0,1,1-Math.abs(k-contact)/(k<contact?20:14))
    q.target=target
   }
  }
 }
 return frames
}
// World-space planted feet. Only a swinging foot progresses between anchors.
export function foot(b,side,t){
 const {s,i,age}=b,lead=side===1
 let x,z,y=0,pitch=0
 if(age<=0||b.land!==null){
  const back=b.land!==null
  const clock=back?t-b.land/rate:t-i*.077
  const start=back?(lead?.10:.40):(lead?.405:.10)
  const step=clamp((clock-start)/.275),p=smooth(0,1,step)
  const X=back?b.x+s*.09*smooth(.12,.73,clock):-.537*s
  const Z=back?b.z-s*.064*smooth(.12,.73,clock):.078*s
  x=X+s*(side*.119+(back?-.09:.131)*p)
  z=Z+s*(side*.052+(back?.064:-.056)*p)
  y=.080*sin(PI*step)**1.6;pitch=-.50*sin(PI*step)**2-.14*sin(PI*2*step)*sin(step*PI)
 }else{
  const fold=smooth(0,.152,age),extend=smooth(.295,.48,age)
  let reach=.146*fold
  x=b.x+s*(side*(.119-.062*fold)-.0404*(1-fold)+reach*(1-extend)+extend*side*.062)
  z=b.z+s*(side*.052+.006*(1-fold))
  y=Math.max(0,b.y-.330+(.094-b.rise)*(1-fold)+.161*fold*(1-extend))
  pitch=-.68*smooth(0,.056,age)*(1-fold)+.53*fold*(1-extend)
  const near=smooth(.34,.265,b.y)*smooth(.31,.43,age)
  y*=1-near;x+=(b.x+s*side*.119-x)*near;pitch*=1-near
 }
 if(b.toeMix&&side===s){
  const [tx,ty,tz]=b.target
  x+=b.toeMix*(tx-s*.081-x)
  y+=b.toeMix*(ty-.05-y)
  z+=b.toeMix*(tz+.019-z)
  pitch+=b.toeMix*(.49-pitch)
 }
 return {x,y:y+.009,z,pitch}
}
