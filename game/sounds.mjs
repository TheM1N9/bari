// Builds the two crowd loops and the recorded clips. Recordings are public domain or CC0, see ../bout/audio/raw/sources.json.
import {execFileSync,execSync} from 'node:child_process'
const SR=32000,TAU=2*Math.PI,{sin,cos,min,max,PI,sqrt}=Math;let sd=77;const R=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296},rn=()=>R()*2-1
const bp=(f,q)=>{let a=0,b=0;return(x,F=f)=>{const g=2*sin(PI*min(.24,F/SR));a+=g*b;b+=g*(x-a-b/q);return b}},lp=f=>{let y=0;return x=>y+=(1-Math.exp(-TAU*f/SR))*(x-y)}
const VOW=[[700,1150,2500],[320,2200,2900],[500,900,2400],[420,1800,2500],[560,1650,2450],[330,800,2300]]
const save=(n,c)=>{const N=c[0].length,b=Buffer.alloc(N*4);for(let i=0;i<N;i++)for(let k=0;k<2;k++)b.writeInt16LE(Math.round(max(-1,min(1,c[k][i]))*32000),i*4+k*2);execFileSync('ffmpeg',['-y','-loglevel','error','-f','s16le','-ar',String(SR),'-ac','2','-i','pipe:0','-c:a','aac','-b:a','72k',`audio/${n}.m4a`],{input:b})}
function crowd(name,x,secs,voices){const X=SR*2,N=secs*SR,c=[new Float32Array(N+X),new Float32Array(N+X)]
 for(let v=0;v<voices;v++){const f0=95+85*R()+(v%6===0?90:0),pan=rn()*.95,g=.35+.65*R(),dist=lp(1500+2200*R()),B=[0,1,2].map(()=>bp(500,7)),L=cos((pan+1)*PI/4),Q=sin((pan+1)*PI/4),loud=R()<.55,pick=()=>VOW[R()*6|0];let ph=R(),V=pick(),W=V,ts=0,d=.2,on=1,pt=1
  for(let i=0;i<N+X;i++){const t=i/SR;if(t>=ts){V=W;W=x>.45&&loud?VOW[R()<.7?0:2]:pick();d=x>.45&&loud?.30+.5*R():.11+.17*R();ts=t+d;on=R()<(x>.3?.95:.66)?1:0;pt=1+.16*rn()+x*(loud?.62:.25)}const u=1-(ts-t)/d,m=min(1,u*2.5),e=on*max(0,sin(PI*min(1,max(0,u)*1.04)))**.6;ph+=f0*pt*(1+.02*sin(t*5+v)-.1*u)/SR;if(ph>1)ph-=1
   const src=(ph<.12?1-ph/.12*2:-.16)+rn()*.1*(1+x);let y=0;for(let k=0;k<3;k++)y+=B[k](src,V[k]+(W[k]-V[k])*m)*[1,.55,.22][k];y=dist(y)*e*g*(.2+x*(loud?1.25:.5));c[0][i]+=y*L;c[1][i]+=y*Q}}
 const o=c.map(a=>{const z=new Float32Array(N);for(let i=0;i<N;i++)z[i]=i<X?a[i]*sqrt(i/X)+a[N+i]*sqrt(1-i/X):a[i];return z});let r=0;for(const a of o)for(const y of a)r+=y*y;r=sqrt(r/N/2);for(const a of o)for(let i=0;i<N;i++)a[i]*=.10/r;save(name,o)}
crowd('murmur',.05,14,34);crowd('roar',.95,10,40)
const raw='../bout/audio/raw/',cut=(n,f,a,b,x='')=>execSync(`ffmpeg -y -loglevel error -ss ${a} -to ${b} -i ${raw}${f} -map 0:a:0 -ac 1 -ar 44100 -af "afade=t=in:d=0.02,afade=t=out:st=${(b-a-.12).toFixed(2)}:d=0.12,${x}loudnorm=I=-16:TP=-2" -c:a aac -b:a 80k audio/${n}.m4a`)
cut('crowRed','Medium_rooster_crowing.ogg',2.86,5.30);cut('crowPale','Small_rooster_crowing.ogg',2.68,4.22);cut('ohh','Ohhh_ahhh.ogg',.02,2.1);cut('clap','Slow_starting_applause.ogg',14,24);cut('cluck','Hen_announcing_shes_lain_an_egg.ogg',1.0,1.7)
