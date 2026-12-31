// Live sound. Every clip comes from sfx/ (see sfx/README.md for credits), this file decides when and how loud.
const {min,max,random}=Math,SET=globalThis.window?.SFX||{}
let vol=1,on=true,A,out,world,score,muff,duck,buf={},ready=false,exc=0,lastPick={},loops={},wait=[]
export const loaded=()=>ready
// Paused games fall silent but the menu over them still clicks.
export function pause(v){if(!A)return;world.gain.setTargetAtTime(v?0:1,A.currentTime,.05);score.gain.setTargetAtTime(v?.22:1,A.currentTime,.12)}
if(globalThis.document)document.addEventListener('visibilitychange',()=>{if(A)document.hidden?A.suspend():A.resume()})
let waking;export function wake(){if(A){if(A.state!=='running'&&!document.hidden)A.resume();return waking}
 A=new (window.AudioContext||webkitAudioContext)({latencyHint:'interactive'});const G=(v,to)=>{const g=A.createGain();g.gain.value=v;g.connect(to);return g}
 const comp=A.createDynamicsCompressor();comp.threshold.value=-10;comp.knee.value=8;comp.ratio.value=6;comp.attack.value=.002;comp.release.value=.16
 out=G(on?vol:0,A.destination);comp.connect(out);muff=A.createBiquadFilter();muff.type='lowpass';muff.frequency.value=20000;muff.Q.value=.4;muff.connect(comp);duck=G(1,muff);world=G(1,duck);score=G(1,duck);loops.dry=comp
 const dec=d=>{const s=atob(d.slice(d.indexOf(',')+1)),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return A.decodeAudioData(u.buffer)}
 return waking=Promise.allSettled(Object.keys(SET).map(async k=>{buf[k]=await Promise.all(SET[k].d.map(dec))})).then(()=>{ready=true;for(const k of['murmur','excited','menu','fightLow','fightHigh','heartbeat'])start(k)})}
// Loops run all the time at zero volume, so the two fight layers never drift apart.
function start(k,at=A.currentTime){const m=SET[k];if(!m||!buf[k])return;const L=loops[k]||={g:A.createGain()};if(L.s)L.s.stop(at);else{L.g.gain.value=0;L.g.connect(k==='murmur'||k==='excited'?world:score)}const s=L.s=A.createBufferSource();s.buffer=buf[k][0];s.loop=true;s.loopStart=m.a;s.loopEnd=m.b;s.connect(L.g);s.start(at,m.a)}
const level=(k,v,t=.3)=>{const L=loops[k];if(L)L.g.gain.setTargetAtTime(v*SET[k].g,A.currentTime,t)}
// Both layers restart on the bell so the first beat lands with it.
export function bell(){if(!ready)return;const t=A.currentTime+.02;start('fightLow',t);start('fightHigh',t)}
// dry: skip the slow-motion filter. n: a fixed variation, otherwise never the same one twice running.
export function play(k,g=1,{pan=0,rate=1,after=0,dry=false,n=null,vary=.035}={}){if(!ready||!buf[k]||!(g>0))return;const B=buf[k];let i=n??random()*B.length|0;if(n===null&&B.length>1&&i===lastPick[k])i=(i+1)%B.length;lastPick[k]=i
 const s=A.createBufferSource(),v=A.createGain();s.buffer=B[i%B.length];s.playbackRate.value=rate*(1+(random()*2-1)*vary);v.gain.value=g*SET[k].g;s.connect(v);let e=v;if(pan&&Number.isFinite(pan)){const p=A.createStereoPanner();p.pan.value=max(-1,min(1,pan));v.connect(p);e=p}e.connect(dry?loops.dry:world);s.start(A.currentTime+after);log?.(k)}
let log=null;export const listen=f=>{log=f}
const dip=(to,hold)=>{if(!A)return;const g=duck.gain,t=A.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(to,t,.03);g.setTargetAtTime(1,t+hold,.25)}
export const volume=v=>{vol=v;if(out)out.gain.value=on?vol:0}
export const mute=v=>{on=!v;if(out)out.gain.value=on?vol:0}
const UI={move:['move',.8],go:['confirm',1],back:['back',1],cut:['cut',.9],slam:['slam',1],pick:['locked',1],plate:['round',.75],round:['round',1],fight:['fight',1],good:['confirm',.9]}
export const ui=(k='move')=>play(UI[k][0],UI[k][1],{dry:true,vary:0})
const HIT={peck:'peck',wing:'wing',whirl:'wing',kick:'kick',flurry:'kick',storm:'kick',leap:'leap',throw:'leap',hawk:'leap',charge:'charge',gale:'charge'}
// e: an event from the ring. voice: which of the three crows this bird has. wet: the foot is in water.
export function hear(e,pan=0,{voice=0,wet=false,hush=1}={}){const p=(e.power??.5)*hush,o={pan};switch(e.type){
 case'flap':return play('flap',.35+.75*p,o)
 case'step':return play(wet?'water':'step',.35+.8*p,o)
 case'launch':play('launch',.5+.6*p,o);return play('flap',.7*p,o)
 case'land':return play(wet?'water':'land',.45+.7*p,o)
 case'jab':return play('whiff',.75,o)
 case'dive':return
 case'lock':return play('lock',1,o)
 case'ruffle':play('ruffle',.9*hush,o);if(random()<.3)play('cluck',.7*hush,{...o,after:.35});return
 case'crow':return play('crow',hush<1?.55:1,{pan:pan*.5,n:voice,vary:0})
 case'refused':return play('back',.35,{dry:true})
 case'super':dip(.45,.75);play('super',1,{pan:pan*.4,dry:true,rate:.8,vary:0});play('gasp',.5,{after:.1});exc=max(exc,.6);return
 case'hit':if(e.move==='finish'){dip(.35,1.1);play('finish',1,{dry:true,vary:0});play('gasp',1,{after:.12});exc=1.2;return}
  if(e.blocked)return play('block',.7+.5*p,o)
  play(HIT[e.move]||'kick',.6+.5*min(1,p),o);if(p>.5&&random()<.5)play('squawk',.75,{...o,after:.07});if(p>.6||e.level==='down')play('gasp',e.level==='down'?1:.55,{after:.09});exc=min(1.1,max(exc,p*(e.level==='down'?1.3:.75)))}}
export const fall=pan=>play('down',1,{pan})
export const counter=()=>play('counter',.9,{dry:true})
export const swell=(move,pan)=>play(move,1,{pan:pan*.4,vary:0})
// The breath before the final blow. s: seconds until it lands.
export const breath=s=>{play('finishRise',1,{dry:true,vary:0,after:max(0,s-.6)});}
export const fury=()=>play('fury',1,{dry:true})
export const cheer=(x=1)=>{exc=max(exc,x);play('cheer',1)}
export const result=won=>{play(won?'win':'defeat',1,{dry:true,vary:0});if(won)play('roar',.9)}
export const count=(down=false)=>play(down?'count':'tick',1,{dry:true,vary:0})
// Every frame. scene: night, fight or quiet. tension and slow are 0 to 1.
export function tick(dt,scene,tension,slow){if(!ready)return;exc*=Math.exp(-dt*.7);const t=A.currentTime,n=scene==='night',f=scene==='fight'
 level('menu',n?1:0,n?.6:.25);level('fightLow',f?1:0,.12);level('fightHigh',f?max(0,min(1,(tension-.3)/.45)):0,.5);level('heartbeat',slow>.3?1.2:0,.08)
 level('murmur',n?.35:.9+.4*tension,.4);level('excited',min(1.3,exc*1.2),.12);muff.frequency.setTargetAtTime(slow>.3?650:20000,t,.05)}
