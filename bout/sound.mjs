// Builds audio/fight.wav from the simulation's own events. Recorded parts are public domain or CC0 (audio/raw/sources.json).
import {execFileSync} from 'node:child_process';import fs from 'node:fs'
import {world,film,speed,T,LENGTH,SHOTS} from './src/film.js'
const SR=48000,N=Math.ceil(LENGTH*SR),TAU=2*Math.PI,{sin,cos,exp,min,max,abs,PI,sqrt,floor,tanh}=Math
let sd=77;const R=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296},rn=()=>R()*2-1,sm=(a,b,x)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
const bus=()=>[new Float32Array(N),new Float32Array(N)],dry=bus(),wet=bus(),crowd=bus(),drum=bus()
const load=f=>{const b=execFileSync('ffmpeg',['-loglevel','error','-i','audio/raw/'+f,'-map','0:a:0','-ac','1','-ar',SR,'-f','f32le','-'],{maxBuffer:1e9});return new Float32Array(b.buffer,b.byteOffset,b.length/4)}
const put=(B,t,x,g=1,pan=0,send=.15)=>{const o=Math.round(t*SR),l=g*cos((pan+1)*PI/4),r=g*sin((pan+1)*PI/4);for(let i=0;i<x.length;i++){const k=o+i;if(k<0||k>=N)continue;B[0][k]+=x[i]*l;B[1][k]+=x[i]*r;if(send){wet[0][k]+=x[i]*l*send;wet[1][k]+=x[i]*r*send}}}
const cut=(x,a,b,rate=1,f=.02)=>{const n=floor((b-a)*SR/rate),o=new Float32Array(n);for(let i=0;i<n;i++){const p=a*SR+i*rate,k=floor(p),u=p-k;o[i]=((x[k]||0)*(1-u)+(x[k+1]||0)*u)*min(1,i/(f*SR),(n-i)/(f*SR))}return o}
const norm=x=>{let m=0;for(const v of x)m=max(m,abs(v));for(let i=0;i<x.length;i++)x[i]/=m||1;return x}
const make=(d,fn)=>{const o=new Float32Array(floor(d*SR));for(let i=0;i<o.length;i++)o[i]=fn(i/SR,i/o.length);return o}
const bp=(f,q)=>{let a=0,b=0;return(x,F=f)=>{const g=2*sin(PI*min(.24,F/SR));a+=g*b;const h=x-a-b/q;b+=g*h;return b}},lp=f=>{let y=0;return(x,F=f)=>y+=(1-exp(-TAU*F/SR))*(x-y)}
// one-shots; s is playback speed, so slow motion stretches and lowers them
const whoosh=(p,s)=>{const D=.17/s**.75,a=bp(300,1.1),b=bp(900,.9),l=lp(2600);let fl=0;return make(D,(t,u)=>{const n=rn(),e=sin(PI*u**.62)**1.7,F=(170+520*sin(PI*u))*s**.35;fl=.72+.28*sin(TAU*t*52*s**.5);return l(a(n,F)*1.0+b(n,F*2.5)*.42)*e*fl*p})}
const thud=(p,s)=>{const f0=92*s**.3,l=lp(900),b=bp(240,1);let ph=0;return make(.34/s**.6,(t,u)=>{ph+=TAU*(f0*(.55+.65*exp(-t*26)))/SR;const n=rn();return(sin(ph)*exp(-t*13*s**.5)*.95+b(n)*exp(-t*26*s**.5)*.65+l(n)*exp(-t*60)*.35)*min(1,t*900)*p})}
const slap=(p,s)=>{const b=bp(1150*s**.3,1.2),c=bp(430*s**.3,1.3);return make(.22/s**.6,t=>{const n=rn();return(b(n)*exp(-t*36*s**.5)*.8+c(n)*exp(-t*20*s**.5))*min(1,t*1500)*p})}
const grit=(p,s)=>{const b=bp(1500,.8),l=lp(3800);return make(.10+.16*p,(t,u)=>l(b(rn()*(R()<.35?1:.25)))*sin(PI*u**.4)**2*p)}
const ruffle=p=>{const b=bp(620,.9);return make(.62,(t,u)=>b(rn())*(.4+.6*abs(sin(TAU*8.5*t)))*sin(PI*u)*p)}
const step=p=>{const b=bp(520,1),c=bp(1900,1);return make(.07,t=>{const n=rn();return(b(n)*exp(-t*70)+c(n)*exp(-t*110)*.4)*min(1,t*1500)*p})}
// Dappu-style frame drum: open bass stroke, dry slap, thin stick.
const dhum=(v,o=1)=>{let p=0;const b=bp(320,2);return make(.42,t=>{p+=TAU*(98*o*(1+.75*exp(-t*38)))/SR;return(sin(p)*exp(-t*9.5)+.35*sin(p*1.59)*exp(-t*17)+.22*sin(p*2.14)*exp(-t*24)+b(rn())*exp(-t*60)*.8)*min(1,t*1800)*v})}
const taa=(v,o=1)=>{let p=0;const b=bp(1900,1.1),c=bp(3600,1.4);return make(.17,t=>{p+=TAU*330*o/SR;const n=rn();return((sin(p)+.6*sin(p*1.51)+.4*sin(p*2.3))*exp(-t*34)*.5+b(n)*exp(-t*44)+c(n)*exp(-t*70)*.55)*min(1,t*2500)*v})}
const kit=v=>{const b=bp(2600,1.6);return make(.06,t=>b(rn())*exp(-t*95)*v)}
// Where each bird sits in the stereo picture is taken from the shot that is on screen.
const P=e=>.42*(e.i?1:-1)
const crowA=norm(cut(load('Medium_rooster_crowing.ogg'),2.86,5.30)),crowB=norm(cut(load('Small_rooster_crowing.ogg'),2.68,4.22,.88)),ohh=load('Ohhh_ahhh.ogg'),clap=load('Slow_starting_applause.ogg'),hen=norm(cut(load('Hen_announcing_shes_lain_an_egg.ogg'),0,9.1)),cluck=norm(load('Hen_cluck.ogg').slice())
const O1=norm(cut(ohh,.02,2.1,1,.08)),O2=norm(cut(ohh,2.72,4.3,1,.08)),AP=norm(cut(clap,12,34,1,.4))
for(const e of world.events){const f=film(e.t),s=speed(e.t),p=e.power??.5
 if(e.type==='flap')put(dry,f-.06/s,whoosh(1.5*p,s),.85,P(e)*(e.show?.2:1),.10)
 if(e.type==='step')put(dry,f,step(.35+.5*p),.34,P(e),.03)
 if(e.type==='launch'){put(dry,f,thud(.55*p,s),.7,P(e));put(dry,f,grit(.5*p,s),.55,P(e))}
 if(e.type==='land'){put(dry,f,thud(.75*p,s),.95,P(e));put(dry,f+.015,grit(.8*p,s),.7,P(e))}
 if(e.type==='hit'){put(dry,f,slap(1.5*p,s),.95,P(e)*.4,.25);put(dry,f,thud(1.15*p,s),1.05,P(e)*.4,.2)}
 if(e.type==='ruffle')put(dry,f,ruffle(1.7*p),.6,P(e)*.4)
 if(e.type==='crow')put(dry,f,e.i?crowA:crowB,e.i?.36:.42,e.i?.12:-.05,.55)}
for(const[t,a,b,r,g,p]of[[4.75,.15,.75,.72,.10,-.3],[9.7,1.0,1.7,.70,.10,.3],[10.9,2.05,2.6,.66,.10,-.3],[11.7,0.6,1.2,.7,.09,.3],[16.4,3.0,3.7,.68,.09,-.2],[28.6,1.4,2.0,.62,.12,.2],[35.8,2.4,3.0,.62,.08,.3]])put(dry,film(t),cut(hen,a,b,r),g*2,p,.12)
// ---- crowd: forty talkers with moving vowels ----
const VOW=[[700,1150,2500],[320,2200,2900],[500,900,2400],[420,1800,2500],[560,1650,2450],[330,800,2300]]
const hits=world.events.filter(e=>e.type==='hit'&&e.power>.3).map(e=>[film(e.t),e.power,speed(e.t)])
const excite=f=>{let x=0;for(const[h,p]of hits){const d=f-h;if(d>-.02)x=max(x,p*sm(-.02,.16,d)*exp(-max(0,d-.45)*1.15))}const w=film(34.05);return min(1.25,x+1.15*sm(w,w+.6,f)*(1-.72*sm(film(36.5),film(38.2),f)))}
const EX=new Float32Array(floor(N/64)+2);for(let i=0;i<EX.length;i++)EX[i]=excite(i*64/SR)
const quiet=f=>1-.62*sm(film(28.3),film(28.9),f)*(1-sm(film(30.95),film(31.3),f))
for(let v=0;v<44;v++){const f0=95+85*R()+(v%6===0?90:0),pan=rn()*.95,g=.35+.65*R(),dist=lp(1500+2200*R()),B=[0,1,2].map(()=>bp(500,7)),L=cos((pan+1)*PI/4),RR=sin((pan+1)*PI/4),loud=R()<.55
 let ph=R(),V=pick(),V2=V,ts=0,d=.2,on=1,pitch=1,vib=R()*9;function pick(){return VOW[R()*6|0]}
 for(let i=0;i<N;i++){const t=i/SR,x=EX[i>>6];if(t>=ts){V=V2;V2=x>.45&&loud?VOW[R()<.7?0:2]:pick();d=(x>.45&&loud?.30+.5*R():.11+.17*R());ts=t+d;on=R()<(x>.3?.95:.66)?1:0;pitch=1+.16*rn()+x*(loud?.62:.25)}
  const u=1-(ts-t)/d,m=min(1,u*2.5),e=on*max(0,sin(PI*min(1,max(0,u)*1.04)))**.6,fr=f0*pitch*(1+.02*sin(t*5+vib)-.10*u);ph+=fr/SR;if(ph>1)ph-=1
  const src=(ph<.12?1-ph/.12*2:-.16+.0*ph)+rn()*.10*(1+x);let y=0;for(let k=0;k<3;k++)y+=B[k](src,V[k]+(V2[k]-V[k])*m)*[1,.55,.22][k]
  y=dist(y)*e*g*(.20+x*(loud?1.25:.5))*quiet(t);crowd[0][i]+=y*L;crowd[1][i]+=y*RR}}
for(let c=0;c<2;c++){let r=0;for(let i=0;i<N;i++)r+=crowd[c][i]**2;r=sqrt(r/N);for(let i=0;i<N;i++)crowd[c][i]*=.056/r}
hits.forEach(([h,p,s],i)=>{if(p<.55&&i%2)return;for(let k=0;k<3;k++)put(crowd,h+.05+.09*k+.05*R(),cut(k&1?O2:O1,0,1.5,(.84+.13*k+.05*rn())),.085*p*(k?.75:1),[-.5,.45,0][k],.35)})
{const w=film(34.05);for(const[o,r,p]of[[.5,1,-.35],[.8,1.09,.4]])put(crowd,w+o,AP.map((x,i)=>{const t=i/SR;return x*sm(0,1.2,t)*(1-.55*sm(3.4,5,t))}),.20*r,p,.2)
 for(let k=0;k<7;k++){const f=1500+900*R(),D=.35+.35*R(),up=.25+.5*R();let q=0;put(crowd,w+.5+R()*5.5,make(D,(t,u)=>{q+=TAU*f*(1+up*sin(PI*u*.9)+.012*sin(TAU*27*t))/SR;return(sin(q)+.08*rn())*max(0,sin(PI*u))**.5}),.030+.018*R(),rn()*.8,.5)}}
// ---- drums ----
const bpm=b=>b,pat=[[0,'D',1],[1.5,'t',.55],[2,'T',.85],[3,'D',.7],[3.5,'k',.4],[4,'T',.9],[5,'t',.5],[5.5,'k',.4],[6,'D',.85],[6.5,'t',.45],[7,'T',.9],[7.5,'t',.55]]
const sections=[[film(4.62),film(9.4),118,.55,1.0],[film(13.4),film(18.88),132,.75,1],[film(21.7),film(27.3),142,.85,1.05],[film(31.55),film(33.8),150,.9,1.1],[film(34.36),film(37.9),150,1.0,1.1]]
for(const[a,b,tempo,g]of sections){const q=60/tempo/2;for(let bar=0;;bar++){const t0=a+bar*8*q;if(t0>=b)break;for(const[k,c,v]of pat){const t=t0+k*q+rn()*.004;if(t>=b)break;const w=g*v*(.88+.24*R())*sm(a-.01,a+1.4,t+.35);for(const[pn,o,dl]of[[-.35,1,0],[.4,1.07,.007]])put(drum,t+dl+rn()*.003,c==='D'?dhum(w,o):c==='k'?kit(w*.8):taa(w*(c==='T'?.62:.36),o),.33,pn,.22)}}
 put(drum,b-.0,dhum(g*1.2,.9),.42,0,.4)}
for(const t of[9.75,10.85,11.9,28.75,29.6,30.35])put(drum,film(t),dhum(.75,.74),.40,0,.5) // held breath
// Slow motion: a low swell while everything else is muffled.
const slowAt=new Float32Array(EX.length);for(let i=0;i<slowAt.length;i++)slowAt[i]=1-speed(T(min(LENGTH-.001,i*64/SR)))
{const a=lp(75),b=lp(75);let p=0;for(let i=0;i<N;i++){const k=slowAt[i>>6];p+=TAU*43/SR;const y=(sin(p)*.5+a(rn())*2.2)*k*.16;dry[0][i]+=y;dry[1][i]+=(sin(p+.4)*.5+b(rn())*2.2)*k*.16}}
for(const[n,b]of Object.entries({dry,wet,crowd,drum})){let p=0,q=0,bad=0;for(const v of b[0]){if(!Number.isFinite(v))bad++;p=max(p,abs(v));q+=v*v}console.log(n,'peak',p.toFixed(2),'rms',sqrt(q/N).toFixed(3),'bad',bad)}
// ---- open-air reverb and mix ----
const rev=bus();for(let c=0;c<2;c++){const D=[1931,2473,3049,3671,4327,5281].map(d=>({b:new Float32Array(d+c*37),i:0,l:lp(3000)}));let e=new Float32Array(6300),ei=0;for(let n=0;n<N;n++){const x=wet[c][n]+crowd[c][n]*.18,o=D.map(d=>d.l(d.b[d.i])),s=o.reduce((a,b)=>a+b,0)/3;let y=0;D.forEach((d,k)=>{d.b[d.i]=x+(o[k]-s)*.70;if(++d.i>=d.b.length)d.i=0;y+=o[k]*(k&1?-1:1)});const sl=e[ei];e[ei]=x;ei=(ei+1)%e.length;rev[c][n]=y*.34+sl*.30}}
const out=Buffer.alloc(N*4+44),F=[lp(20000),lp(20000)],G=[lp(20000),lp(20000)];let env=0,pk=0,ce=0,rms=0
for(let i=0;i<N;i++){const t=i/SR,k=slowAt[i>>6],dk=1-.80*k,cf=20000*(1-k)+620*k,fd=min(1,t/.7)*min(1,max(0,(LENGTH-t)/1.4)),q=[0,1].map(c=>dry[c][i]*1.0+G[c](F[c](crowd[c][i]*1.0+drum[c][i]*1.75*dk,cf),cf)+rev[c][i])
 const m=max(abs(q[0]),abs(q[1]));env=max(m,env*.99985);const g=min(1,.80/max(.80,env));for(let c=0;c<2;c++){const v=tanh(q[c]*g*1.05)*.95*fd;pk=max(pk,abs(v));rms+=v*v;out.writeInt16LE(Math.round(v*32000),44+i*4+c*2)}}
out.write('RIFF',0);out.writeUInt32LE(36+N*4,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);out.writeUInt32LE(SR,24);out.writeUInt32LE(SR*4,28);out.writeUInt16LE(4,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(N*4,40)
fs.writeFileSync('audio/fight.wav',out);console.log('length',LENGTH.toFixed(2),'peak',pk.toFixed(2),'rms',(10*Math.log10(rms/N/2)).toFixed(1)+' dB')
