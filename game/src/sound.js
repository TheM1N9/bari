// Live sound. One-shots are synthesised once at start, crows and crowd are clips.
const {sin,exp,min,max,abs,PI}=Math,TAU=2*PI;let A,out,muff,buf={},gMur,gRoar,ready=false,on=true,drumAt=0,step=0,exc=0
export function pause(v){if(A){if(v)A.suspend();else A.resume()}}
export async function wake(){if(A){A.resume();return}
 A=new (window.AudioContext||webkitAudioContext)({latencyHint:'interactive'});const SR=A.sampleRate,rn=()=>Math.random()*2-1
 const bp=(f,q)=>{let a=0,b=0;return(x,F=f)=>{const g=2*sin(PI*min(.24,F/SR));a+=g*b;b+=g*(x-a-b/q);return b}},lp=f=>{let y=0;return x=>y+=(1-exp(-TAU*f/SR))*(x-y)}
 const make=(d,fn)=>{const n=Math.floor(d*SR),b=A.createBuffer(1,n,SR),o=b.getChannelData(0);for(let i=0;i<n;i++)o[i]=fn(i/SR,i/n);return b}
 const whoosh=()=>{const a=bp(300,1.1),b=bp(900,.9),l=lp(2600);return make(.17,(t,u)=>{const n=rn(),F=170+520*sin(PI*u);return l(a(n,F)+b(n,F*2.5)*.42)*sin(PI*u**.62)**1.7*(.72+.28*sin(TAU*t*52))*1.5})}
 const thud=()=>{const l=lp(900),b=bp(240,1);let p=0;return make(.34,t=>{p+=TAU*92*(.55+.65*exp(-t*26))/SR;const n=rn();return(sin(p)*exp(-t*13)*.95+b(n)*exp(-t*26)*.65+l(n)*exp(-t*60)*.35)*min(1,t*900)})}
 const slap=f=>{const b=bp(1150*f,1.2),c=bp(430*f,1.3);return make(.22,t=>{const n=rn();return(b(n)*exp(-t*36)*.8+c(n)*exp(-t*20))*min(1,t*1500)*1.5})}
 const grit=()=>{const b=bp(1500,.8),l=lp(3800);return make(.22,(t,u)=>l(b(rn()*(Math.random()<.35?1:.25)))*sin(PI*u**.4)**2)},stepS=()=>{const b=bp(520,1),c=bp(1900,1);return make(.07,t=>{const n=rn();return(b(n)*exp(-t*70)+c(n)*exp(-t*110)*.4)*min(1,t*1500)})}
 const tok=()=>{const b=bp(2300,3);return make(.05,t=>b(rn())*exp(-t*90)*2.2)},ruf=()=>{const b=bp(620,.9);return make(.6,(t,u)=>b(rn())*(.4+.6*abs(sin(TAU*8.5*t)))*sin(PI*u)*1.4)}
 const dhum=()=>{let p=0;const b=bp(320,2);return make(.42,t=>{p+=TAU*98*(1+.75*exp(-t*38))/SR;return(sin(p)*exp(-t*9.5)+.35*sin(p*1.59)*exp(-t*17)+.22*sin(p*2.14)*exp(-t*24)+b(rn())*exp(-t*60)*.8)*min(1,t*1800)*.7})},taa=()=>{let p=0;const b=bp(1900,1.1),c=bp(3600,1.4);return make(.17,t=>{p+=TAU*330/SR;const n=rn();return((sin(p)+.6*sin(p*1.51)+.4*sin(p*2.3))*exp(-t*34)*.5+b(n)*exp(-t*44)+c(n)*exp(-t*70)*.55)*min(1,t*2500)*.7})}
 Object.assign(buf,{whoosh:[whoosh(),whoosh(),whoosh()],thud:[thud(),thud()],slap:[slap(1),slap(1.15),slap(.9)],grit:[grit(),grit()],step:[stepS(),stepS(),stepS()],tok:[tok(),tok()],ruffle:[ruf()],dhum:[dhum(),dhum()],taa:[taa(),taa()]})
 const comp=A.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.18;out=A.createGain();out.gain.value=on?.95:0;muff=A.createBiquadFilter();muff.type='lowpass';muff.frequency.value=20000;muff.connect(comp);comp.connect(out);out.connect(A.destination)
 const dec=k=>{const s=atob(window.SND[k].split(',')[1]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return A.decodeAudioData(u.buffer)}
 // Unsupported AAC should not silence the synthesised effects.
 await Promise.allSettled(Object.keys(window.SND).map(async k=>{buf[k]=[await dec(k)]}))
 const loop=k=>{if(!buf[k])return A.createGain();const s=A.createBufferSource(),g=A.createGain();s.buffer=buf[k][0];s.loop=true;s.loopStart=.05;s.loopEnd=s.buffer.duration-.05;g.gain.value=0;s.connect(g);g.connect(muff);s.start();return g};gMur=loop('murmur');gRoar=loop('roar');gMur.gain.value=.5;ready=true}
export function play(k,g=1,pan=0,rate=1,when=0,wet=true){if(!ready||!buf[k]||!(g>0))return;if(!Number.isFinite(pan))pan=0;const s=A.createBufferSource(),v=A.createGain(),p=A.createStereoPanner();s.buffer=buf[k][Math.random()*buf[k].length|0];s.playbackRate.value=rate*(.96+.08*Math.random());v.gain.value=g;p.pan.value=max(-1,min(1,pan));s.connect(v);v.connect(p);p.connect(wet?muff:out);s.start(when||A.currentTime)}
export const mute=v=>{on=!v;if(out)out.gain.value=on?.95:0}
export function hear(e,pan){const p=e.power??.5;switch(e.type){
 case'flap':return play('whoosh',.55*p,pan);case'step':return play('step',.10+.22*p,pan);case'launch':play('thud',.35*p,pan);return play('grit',.4*p,pan);case'land':play('thud',.55*p,pan);return play('grit',.45*p,pan)
 case'ruffle':return play('ruffle',.4,pan);case'crow':return play(e.i?'crowRed':'crowPale',.75,pan*.5);case'refused':return play('tok',.12,pan,.6);case'jab':return play('whoosh',.2,pan,1.7);case'lock':return play('thud',.5,pan)
 case'hit':if(e.blocked){play('thud',.55,pan,1.3);play('tok',.3,pan,.7);return}play('slap',.35+.75*p,pan,1.25-.35*p);if(p>.4)play('thud',.3+.9*p,pan);if(e.move==='peck')play('tok',.45,pan);if(p>.6||e.level==='down')play('ohh',e.level==='down'?.55:.30,0,.95+.15*Math.random());exc=min(1,max(exc,p*(e.level==='down'?1.2:.75)))}}
export const cheer=(x=1)=>{exc=max(exc,x);play('clap',.35,0,1.05);play('ohh',.4,0,1.1)}
const PAT=['D','','','t','T','','D','k','T','','t','k','D','t','T','t']
// Called every frame. tension 0 to 1 drives the drums, slow is 0 to 1 during slow motion.
export function tick(dt,tension,slow){if(!ready)return;exc*=exp(-dt*.75);const t=A.currentTime;gRoar.gain.setTargetAtTime(exc*.75,t,.08);gMur.gain.setTargetAtTime(.45+.2*tension,t,.3);muff.frequency.setTargetAtTime(slow>.3?700:20000,t,.04)
 if(tension<=0){drumAt=t+.05;step=0;return}const q=60/(112+40*tension)/2;if(drumAt<t)drumAt=t+.02;while(drumAt<t+.12){const c=PAT[step%16],g=.22+.30*tension;if(c==='D')play('dhum',g*1.25,-.2,1,drumAt);else if(c==='T')play('taa',g*.8,.2,1,drumAt);else if(c&&(tension>.35||step%4===2))play(c==='t'?'taa':'tok',g*.42,.1,1.05,drumAt);step++;drumAt+=q/2*1.0}}
export const count=n=>play('dhum',.8,0,.8)
