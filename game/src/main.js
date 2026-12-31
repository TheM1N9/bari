import {wetAt,setup,resize,picture,place,emit,cam,cheer as crowdUp,FX,setBirds,showBird,aura,dim,rooster,mood,logo,banner,setBanner,focusLight} from './stage.js'
import {Match,reseed,blank,walk} from './game.js'
import {between,HZ,sm,mix,shake as ruffle,crow,wait} from './sim.js'
import {need,PUSH} from './moves.js'
import {display,ST} from './sim.js'
import {ROOSTERS,KINDS} from './roosters.js'
import {createUI,SOURCE} from './ui.js'
import {Lesson} from './lessons.js'
import {save} from './save.js'
import {MOVES,BOUT,RULES,SRC} from './rules.js'
import {V,clamp,rad} from './solve.js'
import * as snd from './sound.js'
const $=id=>document.getElementById(id),{sin,cos,PI,min,max,exp,abs,hypot,tan,atan2}=Math;let NAME=['Abrasu','Dega']
const canvas=$('gl'),stage=$('stage');let ratio=min(1.5,devicePixelRatio),dirtySize=true
let loaded=0;setup(canvas,window.ART,()=>loaded++)
// ---------- match state ----------
// mode: room (every screen before a match), solo, duel, ladder, watch, learn.
let victoryTimer,match,ui,lesson=null,mode='room',paused=false,acc=0,last=0,real=0,warp={until:0,s:1},slowSeen=0,shake=0,shakeOn=true,side=V(0,0,1),mid=V(0,.3,0),dist=2.4,camT={az:0,d:1,y:0,fov:0,next:0},cine={i:0,until:0},dimNow=0,moodNow=1,room={shot:'title',at:0,cut:true},opts={},lastHow='',device='keys'
const playing=()=>mode!=='room',mine=p=>mode==='duel'||p===0&&(mode==='solo'||mode==='ladder'||mode==='learn'),alone=()=>mode==='solo'||mode==='ladder'||mode==='learn'
reseed(Date.now()&0xffffff)
const calm=()=>{clearTimeout(victoryTimer);warp={until:0,s:1};cine.until=0;acc=shake=slowSeen=bigT=lastCount=0;camera.on=false;$('call').hidden=true;film(false);plate(-1);logo(null);banner(null);seen=0;side.set(0,0,1);camT.next=0;callouts.forEach(c=>c.t=0);bars.forEach(b=>b.lag=100);lesson=null;$('lesson').hidden=true;phase=''}
const newMatch=(cpu,birds)=>{calm();setBirds(...birds);showBird(0,true);showBird(1,true);NAME=birds.map(k=>ROOSTERS[k].name);if(birds[0]===birds[1])NAME=NAME.map((n,i)=>n+' '+(i+1));match=new Match();match.onlog=onlog;match.start({cpu,birds,practice:mode==='learn',film:mode!=='learn'})}
// ---------- film ----------
let filmOn=false;const film=v=>{if(v!==filmOn){filmOn=v;document.body.classList.toggle('film',v)}}
// Name plate for each bird in the introduction. -1 clears it.
let plateI=-1;const plate=i=>{if(i===plateI)return;plateI=i;const P=$('plate');P.hidden=$('skipT').hidden=i<0;if(i<0)return;const r=ROOSTERS[match.birds[i]];P.className=i?'r':'';P.innerHTML=`<small>${mode==='duel'?'Player '+(i+1):alone()?(i?'Rival':'Your rooster'):r.title}</small><b>${r.name}</b><span>${mode==='duel'||alone()?r.title+'. ':''}${r.style}</span>`;$('skipT').textContent=touchy?'Tap to skip':'Space to skip';snd.ui('plate')}
const skip=()=>{if(match?.phase==='intro'&&match.age<match.introT-2.7&&!paused){match.skip();return true}}
// ---------- input ----------
const KEYS={KeyW:[0,'up'],KeyS:[0,'down'],KeyA:[0,'left'],KeyD:[0,'right'],KeyF:[0,'peck'],KeyG:[0,'wing'],KeyH:[0,'kick'],Space:[0,'jump'],KeyQ:[0,'guard'],KeyE:[0,'super'],
 ArrowUp:[1,'up'],ArrowDown:[1,'down'],ArrowLeft:[1,'left'],ArrowRight:[1,'right'],KeyJ:[1,'peck'],KeyK:[1,'wing'],KeyL:[1,'kick'],KeyI:[1,'jump'],KeyU:[1,'guard'],KeyO:[1,'super'],Numpad4:[1,'super'],Numpad1:[1,'peck'],Numpad2:[1,'wing'],Numpad3:[1,'kick'],Numpad0:[1,'jump'],NumpadEnter:[1,'guard']}
const held=[{},{}],touch={x:0,y:0,on:false},padWas=[{},{}],ACT=['peck','wing','kick','jump','guard','super']
const press=(p,k)=>{if(match&&!paused&&!ui.screen&&skip())return;if(!match||!mine(p)||paused||ui.screen)return;match.inputs[p].press[k]=true}
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;device='keys'
 if(ui.key(e)){e.preventDefault();return}if(ui.screen&&ui.screen!=='pause'||document.querySelector('dialog[open]'))return
 if(e.code==='Escape'||e.code==='KeyP'){if(playing()){e.preventDefault();setPause(!paused)}return}
 if(playing()&&['Space','Enter','KeyF','KeyJ'].includes(e.code)&&!e.repeat&&skip()){e.preventDefault();return}
 const k=KEYS[e.code];if(!k||!playing()||paused)return;e.preventDefault();if(e.repeat)return;const p=alone()?0:k[0];held[p][k[1]]=true;if(ACT.includes(k[1]))press(p,k[1])})
addEventListener('keyup',e=>{const k=KEYS[e.code];if(k){held[0][k[1]]&&(alone()||k[0]===0)&&(held[0][k[1]]=false);held[k[0]][k[1]]=false}})
addEventListener('blur',()=>{held[0]={};held[1]={};if(playing()&&mode!=='watch'&&!ui.screen&&!ui.busy)setPause(true)})
function readInputs(){
 const pads=[...(navigator.getGamepads?.()||[])].filter(Boolean)
 for(let p=0;p<2;p++){const h=held[p],o=match.inputs[p],menu=!!ui.screen||!!document.querySelector('dialog[open]');let x=(h.right?1:0)-(h.left?1:0),y=(h.up?1:0)-(h.down?1:0),g=!!h.guard
  // One pad belongs to player one when alone, otherwise to player two, so keyboard and pad can share.
  const pad=menu&&ui.screen!=='pick'||alone()?(p===0?pads[0]:null):pads.length>1?pads[p]:p===1?pads[0]:null
  if(pad){const b=pad.buttons.map(b=>b.pressed),ax=pad.axes;if(hypot(ax[0],ax[1])>.28){x=ax[0];y=-ax[1]}if(b[14])x=-1;if(b[15])x=1;if(b[12])y=1;if(b[13])y=-1;const m={peck:b[2],wing:b[3],kick:b[1],jump:b[0],guard:b[4]||b[6],super:b[5]||b[7]},d={left:x<-.5,right:x>.5,up:y>.5,down:y<-.5,ok:b[0],back:b[1]};if(b.some(Boolean)||hypot(ax[0],ax[1])>.5)device='pad'
   for(const k in m){if(m[k]&&!padWas[p][k])press(p,k);padWas[p][k]=m[k]}for(const k in d){if(menu&&d[k]&&(!padWas[p]['n'+k]||k.length>2&&k!=='back'&&real-(padWas[p].at||0)>.32&&k!=='ok')){padWas[p].at=real;ui.pad(p,k)}padWas[p]['n'+k]=d[k]}g||=m.guard;if(b[9]&&!padWas[p].start&&playing()&&!document.querySelector('dialog[open]'))setPause(!paused);padWas[p].start=b[9]}
  else padWas[p]={}
  if(menu||!mine(p)){if(!(mode==='learn'&&p===1)){o.mx=o.my=0;o.guard=false}continue}
  if(p===0&&touch.on){x=touch.x;y=touch.y;g||=!!touch.guard}
  // Screen directions become towards, away and around.
  const b=match.w.b[p],[a,c]=b.dir(),wx=side.z*x-side.x*y,wz=-side.x*x-side.z*y;o.mx=clamp(wx*a+wz*c,-1,1);o.my=clamp(wx*-c+wz*a,-1,1);if(abs(o.mx)<.2)o.mx=0;if(abs(o.my)<.2)o.my=0;o.guard=g}
}
// ---------- scores and callouts ----------
const bars=[0,1].map(i=>({fury:$('fury'+i),fuI:$('fury'+i).querySelector('i'),fuT:$('fury'+i).querySelector('span'),bal:$('bal'+i),lagE:$('lag'+i),sta:$('sta'+i),say:$('say'+i),pips:$('pip'+i),lag:100})),callouts=[{t:0},{t:0}];let seen=0,bigT=0
const say=(i,t,c='')=>{callouts[i].t=1.15;bars[i].say.innerHTML=t;bars[i].say.className='say '+c},big=(t,s='',d=1.3,sub='',slab=-1)=>{bigT=d;const C=$('call');C.hidden=true;$('big').innerHTML=t;$('big').className=s;$('sub').textContent=sub;C.className=slab<0?'hit':slab?'slab right':'slab';C.style.setProperty('--s',slab===1?'#17568f':'#c9200f');C.hidden=false}
function onlog(e){
 lesson?.event(e)
 if(e.type==='hit'&&e.level==='flung')return
 if(e.type==='hit'){const n=MOVES[e.move].name;if(e.counter)snd.counter();say(e.by,(e.chain>1?`<b>${e.chain} hits</b>`:'')+(e.counter?'Counter ':'')+n,e.counter?'hot':'');if(e.blocked)say(1-e.by,'Braced');if(e.level==='down'){warp={until:real+.75,s:.24};if(playing())ui.flash()};if(e.level==='dazed'){warp={until:real+.8,s:.22};big('Finish','c'+e.by,2.6,mine(e.by)?'Press any attack':'')};shake=max(shake,e.loss/22)}
 if(e.type==='warning'&&e.n<BOUT.warnings)say(e.by,`Warning ${e.n} of ${BOUT.warnings}: attack`,'hot')
 if(e.type==='rise')say(e.by,'Up again')
 if(e.type==='win'&&e.by<0){if(playing())big('Round drawn','',3,'Both birds refused to fight. Replaying the round');return}
 if(e.type==='win'){warp={until:real+(e.how==='final blow'?1.7:1.0),s:e.how==='final blow'?.16:.20};const how={'final blow':'Sent out of the ring','over the line':NAME[1-e.by]+' left the ring','third knockdown':'Third knockdown','beak on the ground':NAME[1-e.by]+'’s beak touched the ground','refused to fight':NAME[1-e.by]+' refused to fight','more balance at time':'Time. '+NAME[e.by]+' had more balance','next hit after time':'Next hit after time'}[e.how]||e.how;lastHow=how
  if(playing()&&mode!=='learn')victoryTimer=setTimeout(()=>big(match.score[e.by]>=BOUT.wins?NAME[e.by]+' wins':NAME[e.by]+' takes it','',3.2,how,e.by),e.how==='final blow'?1500:700);if(match.score[e.by]>=BOUT.wins&&playing()&&mode!=='learn')setTimeout(()=>snd.result(!alone()||e.by===0),e.how==='final blow'?1500:700);else snd.cheer(.95);crowdUp(1.1)}
}
let phase='',lastCount=0,lastSec=0,acted=-1,called=false
const SKEY={keys:['E','O'],pad:['RB','RB'],touch:['Super','Super']}
function hud(dt){
 const m=match,r=m.w.ref;if(m.phase!==phase){phase=m.phase
  if(playing()&&phase==='intro'&&mode!=='learn'){if(m.round>1)snd.ui('round'),big('Round '+m.round,'',1.7,m.score[0]===1&&m.score[1]===1?'Winner takes the match':'')}
  if(phase==='fight'&&playing())mode==='learn'?startLesson():(big('Fight','',.8),snd.ui('fight'),snd.bell())
  if(phase==='done'){if(mode==='watch')newMatch([save.level,save.level],m.birds);else if(mode!=='learn'){show('hud',false);show('pad',false);ui.end(mode,m,lastHow+'.')}}}
 if(playing()&&m.phase==='intro'&&mode!=='learn'){const pre=m.introT-2.7,on=pre>0&&m.age<pre;plate(on?(m.age<pre/2?0:1):-1);if(on){const i=plateI;if(acted!==i){acted=i;m.w.b[i].do(i?crow(m.w.b[i]):display(m.w.b[i],4))}}else{if(acted>=0){acted=-1;const b=m.w.b;b.forEach(x=>{x.face=null})}if(m.round===1&&pre>0&&!called&&m.age>pre+.5){called=true;big('Round 1','',1.6);snd.ui('round')}}}else{plate(-1);acted=-1;called=false}
 film(ui.screen==='title'||playing()&&(plateI>=0||real<cine.until||m.phase==='over'&&m.age>1.1&&m.w.ref.over?.winner>=0&&!ui.screen))
 if(!playing())return
 r.fury.forEach((f,i)=>{const b=bars[i],full=f>=100;b.fuI.style.transform=`scaleX(${f/100})`;if(full!==b.full){if(full&&b.full===false)snd.fury();b.full=full;b.fury.classList.toggle('full',full);b.fuT.innerHTML=full&&mine(i)?`Super <kbd>${SKEY[device][i]}</kbd>`:full?'Super ready':'Fury';if(i===0)$('pad').querySelector('[data-k=super]').hidden=!full;if(full&&m.phase==='fight')say(i,'Super ready','hot')}})
 r.s.forEach((s,i)=>{const b=bars[i];b.lag=s.bal>b.lag?s.bal:max(s.bal,b.lag-(callouts[1-i].t>.6?0:55*dt));b.bal.style.transform=`scaleX(${s.bal/100})`;b.lagE.style.transform=`scaleX(${b.lag/100})`;b.sta.style.transform=`scaleX(${s.sta/100})`;b.sta.classList.toggle('low',s.sta<18);b.pips.dataset.n=m.score[i];callouts[i].t-=dt;b.say.style.opacity=callouts[i].t>0?min(1,callouts[i].t*4):0})
 const sec=Math.ceil(m.clock);if(sec!==lastSec){lastSec=sec;$('clock').textContent=sec;$('clock').classList.toggle('low',sec<=10&&m.phase==='fight');if(sec<=5&&sec>0&&m.phase==='fight'&&playing())snd.count()}
 const d=r.s.findIndex(s=>s.down);if(d>=0&&m.phase==='fight'){const n=Math.floor(m.w.t-r.s[d].downAt)+1;if(n!==lastCount){lastCount=n;if(playing()){big(String(min(n,BOUT.count)),'c'+d,1.05,'');snd.count(true)}}const b=m.w.b[d],human=mine(d);$('push').hidden=!human;if(human){$('push').style.setProperty('--k',min(1,(b.mash||0)/need(b)));$('pushT').textContent='Tap any attack to rise'}}
 else{lastCount=0;const L=m.w.lock,h=L&&playing()&&mode!=='watch';$('push').hidden=!h;if(h){const p=m.brains[0]?1:0;$('push').style.setProperty('--k',mode==='duel'?clamp(.5+(m.w.b[0].push-m.w.b[1].push)/PUSH/2):min(1,m.w.b[p].push/PUSH));$('pushT').textContent='Tap any attack to throw'}}
 if(bigT>0){bigT-=dt;if(bigT<=0)$('call').hidden=true}
 m.w.b.forEach((b,i)=>{const e=hypot(b.x,b.z)>BOUT.ring-.32&&m.phase==='fight';bars[i].bal.parentElement.parentElement.classList.toggle('edge',e)})
}
// Sounds that follow what a body does, not when a button was pressed.
const cue=[null,null],wasDown=[0,0];function bodies(){match.w.b.forEach((b,i)=>{const c=cue[i];if(c&&b.state==='active'){cue[i]=null;if(c.move!=='finish')snd.swell(c.move,c.pan)}const d=b.state==='down';if(d&&!wasDown[i])snd.fall(0);wasDown[i]=d})}
function events(){const E=match.w.events;for(;seen<E.length;seen++){const e=E[seen];emit(e);
  if(e.type==='super'){const M=MOVES[e.move];cine={i:e.i,until:real+(e.move==='finish'?.9:.75)};warp={until:real+.62,s:.30};if(playing()){big(M.name,'',1.05,'',e.i);ui.flash()}}
  if(e.type==='hit'&&e.move==='finish'){warp={until:real+1.5,s:.14};shake=2.2;if(playing())ui.flash()}
  const rx=side.z*e.x-side.x*e.z,pan=clamp((rx-(side.z*mid.x-side.x*mid.z))*.6,-.8,.8);{const h=e.type==='step'||e.type==='land'?wetAt(e.x,e.z)>.18:false;if(e.type!=='refused'||mine(e.i)&&playing())snd.hear(e,pan,{voice:KINDS.indexOf(match.birds?.[e.i])%3,wet:h,hush:playing()?1:.5})}if(e.type==='super'&&e.move==='finish')snd.breath(1.41);if(e.type==='super')cue[e.i]={move:e.move,pan,t:real}
  if(e.type==='hit'&&e.level!=='down'&&real>warp.until)warp={until:real+.025+.075*e.power,s:.05};if(e.type==='refused'&&mine(e.i)&&playing())say(e.i,e.why==='not enough stamina'?'Out of stamina':e.why==='must break off'?'Break off':e.why==='rival is down'?'Wait, rival is down':e.why==='cooldown'?'Not ready':e.why==='fury not full'?'Super not ready':e.why==='too far away'?'Too far to lock':'','dim')}
 if(seen>=600||E.length<seen){seen=E.length}}
const trim=()=>{const E=match.w.events;if(E.length>400){E.length=0;seen=0}}
// ---------- camera ----------
const ANG=[[0,1,.36,34],[.55,.95,.20,38],[-.6,1.0,.30,36],[0,.74,.30,34],[.25,1.25,1.25,40],[-.25,.85,.13,40],[1.05,1.05,.45,38]]
function camera(s,dt){
 if(mode==='room')return roomCamera(s,dt)
 if(plateI>=0){const n='plate'+plateI,c=room.shot!==n;if(c){room.shot=n;room.at=real}focusLight(s[plateI].p.x,s[plateI].p.z,2.4,touchy?2048:4096);camera.on=false;return fly(shotOf(n,real-room.at,s),c,4,dt,s)}room.shot='';focusLight(0,0,1)
 const asp=stage.clientWidth/stage.clientHeight,A=s[0].p,B=s[1].p,ax=B.x-A.x,az=B.z-A.z,g=hypot(ax,az)||1e-3,show=mode==='watch'&&match.phase!=='intro',over=match.phase==='over'||match.phase==='done'
 if(!over)overAt=real;let px=-az/g,pz=ax/g;if(px*side.x+pz*side.z<0){px=-px;pz=-pz}const k=1-exp(-dt*(g<.42?.6:3.2));side.x+=(px-side.x)*k;side.z+=(pz-side.z)*k;side.y=0;side.normalize()
 let tx=(A.x+B.x)/2,tz=(A.z+B.z)/2,up=max(0,max(A.y,B.y)-.36),ty=.37+.55*up,fov=asp<1?mix(60,40,clamp((asp-.45)/.55)):35,wantD=max(1.86,(g/2+(asp<1?.65:.52))/(tan(fov*rad/2)*asp))+1.15*up,yy=.40,ang=0,ap=.0026
 const oa=match.phase==='done'?9:match.age;if(over&&oa>1.1&&match.w.ref.over?.winner>=0){const w=s[match.w.ref.over.winner].p,u=sm(1.1,2.4,oa);tx=mix(tx,w.x,u);tz=mix(tz,w.z,u);wantD=mix(wantD,asp<1?1.9:1.55,u);ty=mix(ty,.42,u);yy=mix(yy,.20,u);ang=.5*sin((real-overAt)*.22)*u;ap=.006}
 if(match.phase==='intro'&&!show){const u=sm(0,2.5,match.age-match.introT+2.7);ang=mix(-.75,0,u);wantD*=mix(1.12,1,u);yy=mix(1.05,yy,u)}
 if(show){if(real>camT.next){camT.i=((camT.i??-1)+1+(Math.random()*3|0))%ANG.length;camT.next=real+3.2+Math.random()*3;camT.cut=true}const q=ANG[camT.i];ang=q[0]+.06*sin(real*.5);wantD=max(1.5,wantD*q[1]);yy=q[2];if(asp>=1)fov=q[3];ap=.0036}
 if(real<cine.until){const c=s[cine.i],o=s[1-cine.i].p;tx=mix(c.p.x,o.x,.16);tz=mix(c.p.z,o.z,.16);ty=.40+up*.6;wantD=asp<1?1.75:1.28;yy=.24;ang+=(cine.i?-1:1)*.38;ap=.006}
 if(match.w.ref.daze&&real>=cine.until){wantD*=.86;yy=.30}
 if(real<warp.until&&warp.s>.1&&real>=cine.until)wantD*=.90
 const quick=real<cine.until?2.2:1,cut=camT.cut||!camera.on;camT.cut=false;camera.on=true;const r=cut?1:1-exp(-dt*4.5*quick),rd=cut?1:1-exp(-dt*3*quick);angNow=cut?ang:angNow+(ang-angNow)*(1-exp(-dt*5));ang=angNow;mid.x+=(tx-mid.x)*r;mid.z+=(tz-mid.z)*r;mid.y+=(ty-mid.y)*r;dist+=(min(wantD,3.6)-dist)*(wantD>dist?r:rd);camera.y=cut?yy:camera.y+(yy-camera.y)*rd
 const cx=side.x*cos(ang)+side.z*sin(ang),cz=side.z*cos(ang)-side.x*sin(ang);let x=mid.x+cx*dist,z=mid.z+cz*dist;const R=hypot(x,z),lim=3.72;if(R>lim){x*=lim/R;z*=lim/R}
 shake*=exp(-dt*9);const q=shakeOn?shake*.010:0;cam.position.set(x+q*sin(real*71),camera.y+q*sin(real*83+1),z+q*sin(real*64+2));cam.fov=2*Math.atan(Math.tan(fov*rad/2)*max(1,wantD/3.6))/rad;cam.aspect=asp;cam.up.set(0,1,0);cam.lookAt(mid.x,mid.y,mid.z)
 // On the results screen the winner stands clear of the text.
 const W=stage.clientWidth,H=stage.clientHeight,aside=ui.screen==='end'?1:0;endOff=cut?aside:endOff+(aside-endOff)*(1-exp(-dt*3));if(endOff>.004)cam.setViewOffset(W,H,asp<1.1?0:-W*.19*endOff,asp<1.1?H*.20*endOff:0,W,H);else cam.clearViewOffset()
 cam.updateProjectionMatrix();cam.updateMatrixWorld();return{focus:mid.clone(),ap,cut}
}
let angNow=0,endOff=0,overAt=0
// Named shots: what to look at, from which side, how high, how far, which lens, and where it sits on the screen.
const SEQ=[['low',3.6],['glare',3.0],['stare',3.0],['logo',18]],LONG=SEQ.reduce((a,q)=>a+q[1],0)
function shotOf(n,q,s){
 const asp=stage.clientWidth/stage.clientHeight,tall=asp<1.05,A=s[0].p,B=s[1].p,a=s[0].head,b=s[1].head,mx=(A.x+B.x)/2,mz=(A.z+B.z)/2,t=min(q,12),o=(x,y,z,az,h,d,fov,ox=0,oy=0,ap=.006)=>({x,y,z,az,h,d:tall?d*1.18:d,fov:tall?fov*1.35:fov,ox:tall?0:ox,oy:tall?(ox?.17:oy*1.6):oy,ap}),br=sin(real*.4)
 switch(n){
  case'low':return o(mx-.10+.05*t,.27,mz,-.62+.05*t,.07,2.05-.07*t,33,0,0,.004)
  case'glare':return o(b.x+.03,b.y-.055,b.z,-.62+.045*t,b.y-.10,1.22-.05*t,27,.12,0,.006)
  case'stare':return o(mx,.36,mz,.16-.05*t,.30,1.42-.05*t,30,0,0,.005)
  case'beak':return o(a.x-.03,a.y-.02,a.z,1.02-.06*t,a.y-.02,.74-.02*t,27,0,0,.010)
  case'feet':return o(A.x+.05,.075,A.z,-.62+.07*t,.055,.80,28,0,0,.010)
  case'eye2':return o(b.x+.04,b.y-.03,b.z,-.95+.07*t,b.y-.05,.80-.02*t,27,0,0,.010)
  case'logo':return{x:0,y:tall?.62:.50,z:-.5,az:.10*sin(real*.13),h:.13+.012*br,d:(tall?3.0:2.72)-.018*t,fov:tall?64:41,ox:0,oy:0,ap:.0024}
  case'tour':return o(A.x+.02,.41,A.z,.72+.05*br,.17,1.34,36,-.20)
  case'versus':return o(mx,.34,mz,.20+.05*br,.24,1.80,36,-.15)
  case'duel':return o(mx+.10,.34,mz,-1.02+.04*br,.36,1.95,36,-.21)
  case'train':return o(A.x+.04,.33,A.z,.06+.05*br,.24,1.22,36,-.19)
  case'watch':return o(mx,.20,mz,.55+.07*br,1.25,2.55,38,-.14,0,.004)
  case'eye':return o(a.x-.04,a.y-.05,a.z,.95+.05*br,a.y-.03,1.0,28,-.20,0,.007)
  case'one':return o(A.x+.02,.42,A.z,.56+.06*br,.20,1.62,36,-.03,.12)
  case'rival':return o(B.x-.02,.42,B.z,-.56+.06*br,.20,1.62,36,.03,.12)
  case'pair':return o(mx,.34,mz,.05*br,.22,1.95,36,0,.13)
  case'tower':return o(mx,.38,mz,.10+.05*br,.16,2.05,36,0,.10)
  case'plate0':return o(A.x+.02,.44,A.z,.74-.09*t,.15,1.62-.06*t,36,-.19)
  case'plate1':return o(B.x-.02,.44,B.z,-.74+.09*t,.15,1.62-.06*t,36,.19)
  case'face':return{x:a.x-.045,y:a.y-.055,z:a.z,az:.55,h:a.y-.02,d:1.0,fov:17,ox:0,oy:0,ap:.012}
 }}
const now={};
function fly(g,cut,rate,dt){const k=cut?1:1-exp(-dt*rate);for(const i in g)now[i]=cut||now[i]===undefined?g[i]:now[i]+(g[i]-now[i])*k
 const W=stage.clientWidth,H=stage.clientHeight;let x=now.x+sin(now.az)*now.d,z=now.z+cos(now.az)*now.d;const R=hypot(x,z);if(R>3.72){x*=3.72/R;z*=3.72/R}shake*=exp(-dt*9);const q=shakeOn?shake*.01:0
 cam.position.set(x+q*sin(real*71),max(.04,now.h)+q*sin(real*83),z);cam.fov=now.fov;cam.aspect=W/H;cam.up.set(0,1,0);cam.lookAt(now.x,now.y,now.z);cam.setViewOffset(W,H,now.ox*W,now.oy*H,W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld();return{focus:V(now.x,now.y,now.z),ap:now.ap,cut}}
function roomCamera(s,dt){
 let n=room.shot,q=real-room.at,cut=room.cut;room.cut=false;const tall=stage.clientWidth<stage.clientHeight*1.05
 if(n==='title'){let u=q%LONG,i=0;while(u>=SEQ[i][1])u-=SEQ[i++][1];n=SEQ[i][0];q=u;cut||=room.seq!==i;room.seq=i;$('press').hidden=n!=='logo'}
 if(n==='logo'||n==='title'||HOME.includes(n))logo(tall?{s:.62,y:.62,z:-1.15}:{s:.98,z:-1.05});else logo(null)
 {const pair=['logo','versus','duel','watch','pair','tower','low','stare'].includes(n),i=['rival','eye2','glare'].includes(n)?1:0;focusLight(pair?0:s[i].p.x,pair?-.15:s[i].p.z,pair?1.7:2.6,touchy?2048:4096)}
 const v=fly(shotOf(n,q,s),cut,HOME.includes(n)?2.6:5,dt)
 if(n==='one'||n==='rival')setBanner(0,tall?.52:.34,.94,tall?.30:.54,now.d+.75)
 if(n==='title'||n==='logo')v.focus.set(0,.4,-.5);return v
}
const HOME=['tour','versus','duel','train','watch','eye'],PROUD=['tour','eye','one','rival','glare','beak','eye2','face']
// Between fights a bird stands tall, looks about, shakes itself and now and then beats its wings.
function*proud(b){b.to({...ST.tall,pitch:44*D2,flare:.35},5);let n=.6+2*Math.random();for(let k=0;;k++){yield*wait(b,n);const r=Math.random();if(r<.35){b.T.tilt=(Math.random()-.5)*.5;b.T.lookUp=.25*Math.random();yield*wait(b,.5);b.T.tilt=0;b.T.lookUp=0}else if(r<.55)yield*ruffle(b);else if(r<.72&&room.shot!=='eye'){yield*display(b,3)}b.to({...ST.tall,pitch:44*D2,flare:.35},5);n=1.2+2.6*Math.random()}}
const D2=PI/180
// ---------- loop ----------
// A machine that cannot keep up loses the costliest effects first, then resolution.
let slowN=0,gfx='auto',SHED=['mirror','ao','shafts','blur']
function loop(now){
 requestAnimationFrame(loop);const raw=(now-last)/1000;last=now;const dt=min(.05,raw);if(!(dt>0))return
 if(dirtySize&&stage.clientWidth){dirtySize=false;resize(stage.clientWidth,stage.clientHeight,ratio)}if(document.hidden)return
 if(ui.screen!=='pick'||navigator.getGamepads)readInputs() // Keep Start responsive even while the simulation is paused.
 if(!paused){real+=dt;const ts=real<warp.until?warp.s:1;acc+=dt*ts*HZ;let n=0;while(acc>=1&&n++<14){match.step();acc--}if(acc>=1)acc=0;events();bodies();trim();hud(dt)
  slowSeen+=((ts<.3&&warp.s>.1?1:0)-slowSeen)*min(1,dt*20);lesson?.tick(dt);{const w=match.w,sup=w.b.some(b=>b.state==='active'&&w.ref.fury[b.i]<1&&w.t-(w.ref.s[b.i].last[w.sup[b.i]]??-9)<1.9);const want=mode==='room'?0:real<cine.until?1:w.ref.daze?.62:sup?.4:0;dimNow+=(want-dimNow)*min(1,dt*9);dim(dimNow);const mw=mode==='room'?1:plateI>=0?.82:match.phase==='intro'&&match.film&&match.round===1?.12:real<cine.until?.80:w.ref.daze?.55:ui.screen==='end'?.80:match.phase==='over'&&match.age>1.1?.8:.26;moodNow=room.snap?mw:moodNow+(mw-moodNow)*min(1,dt*(mw>moodNow?7:2.4));room.snap=false;mood(moodNow);if(mode==='room'){const P=PROUD.includes(room.shot==='title'?SEQ[room.seq||0][0]:room.shot);w.b.forEach(b=>{if(b.idle)b.pose_='';if(b.pose_==='busy')return;const g=P?'proud':'walk';if(b.pose_!==g){b.do(P?proud(b):walk(b));b.pose_=g}});if(P||HOME.includes(room.shot)||room.shot==='title')w.b.forEach(b=>aura(b,.35))}w.b.forEach((b,i)=>{if(playing()&&w.ref.fury[i]>=100&&match.phase==='fight')aura(b)})}const m=match,low=min(...m.w.ref.s.map(s=>s.bal))/100;snd.tick(dt,mode==='room'||plateI>=0||ui.screen==='end'?'night':m.phase==='fight'?'fight':'quiet',mode==='room'?0:1-low,slowSeen)
  if(raw>.024)slowN++;else slowN=max(0,slowN-.5);if(slowN>45&&gfx==='auto'){slowN=0;if(SHED.length)FX[SHED.shift()]=0;else if(ratio>.55){ratio*=.82;dirtySize=true}}}
 const w=match.w,u=clamp(acc),s=[0,1].map(i=>between(w.prev[i],w.now[i],u));place(s,w.t-(1-u)/HZ,real,paused?0:dt);picture(camera(s,paused?0:dt),{f:real,fade:1,dt:paused?0:dt})
}
// ---------- screens ----------
const show=(id,v)=>{$(id).hidden=!v}
const touchy=matchMedia('(hover:none) and (pointer:coarse)').matches;if(touchy)device='touch'
function setMode(m){mode=m;document.body.dataset.mode=m;const p=playing();show('hud',p);paused=false;snd.pause(false);held[0]={};held[1]={};touch.on=touchy&&alone();show('pad',touch.on);bars.forEach(b=>b.full=undefined)}
function setPause(v){if(!playing()||match.phase==='done'||ui.screen&&ui.screen!=='pause')return;paused=v;snd.pause(v);v?ui.show('pause'):ui.hide()
 if(v){held[0]={};held[1]={};touch.guard=false;touch.x=touch.y=0;$('stick').firstElementChild.style.transform='';for(const i of match.inputs)i.press={}}}
// What a control is called on the device in use.
const LABEL={keys:{move:['W','A','S','D'],round:['W','S'],peck:['F'],kick:['H'],wing:['G'],jump:['Space'],guard:['Q'],dodge:['W + Space','A + Space'],lock:['Q + F'],super:['E'],tap:['F','G','H'],any:['F','G','H','Space']},pad:{move:['Left stick'],round:['Stick up or down'],peck:['X'],kick:['B'],wing:['Y'],jump:['A'],guard:['LB'],dodge:['Direction + A'],lock:['LB + X'],super:['RB'],tap:['X','Y','B'],any:['X','Y','B','A']},touch:{move:['Stick'],round:['Stick up or down'],peck:['Peck'],kick:['Kick'],wing:['Wing'],jump:['Leap'],guard:['Guard'],dodge:['Stick + Leap'],lock:['Guard + Peck'],super:['Super'],tap:['Peck'],any:['Peck','Kick']}}
function startLesson(){if(lesson)return;const L=$('lesson');lesson=new Lesson(match,{show:(s,i,n)=>{L.hidden=false;L.className='';$('lesN').textContent=`Step ${i+1} of ${n}`;$('lesH').textContent=s.t;$('lesP').textContent=s.say;$('lesT').innerHTML=s.k.map(k=>`<span>${k==='move'||k==='round'||k==='tap'||k==='any'||s.k.length===1?'':({peck:'Peck',kick:'Kick',wing:'Wing'}[k]||'')+' '}${LABEL[device][k].map(x=>`<kbd>${x}</kbd>`).join(' ')}</span>`).join('')},good:()=>{L.className='good';$('lesP').textContent='Good.';snd.ui('go')},end:()=>{lesson=null;L.hidden=true;show('hud',false);show('pad',false);ui.learned()}})}
$('lesSkip').onclick=()=>{lesson?.skip();document.activeElement?.blur()}
const app={touchy,
 start(m,o={}){snd.wake();opts={...opts,...o};setMode(m);ui.hide();const cpu=m==='solo'?[null,save.level]:m==='ladder'?[null,opts.cpu]:m==='watch'?[save.level,save.level]:[null,null];newMatch(cpu,opts.birds);bars.forEach((b,i)=>{$('n'+i).innerHTML=NAME[i]+(m==='duel'?` <small>Player ${i+1}</small>`:alone()&&i===0?' <small>You</small>':'');$('face'+i).src=window.FACE[opts.birds[i]]||''})},
 // The birds stand in the dark ring while a screen is open. who: rooster whose name hangs behind it.
 room(k,shot,who){const fresh=mode!=='room';if(fresh||!match){setMode('room');calm();match=new Match();match.w.place([[-.52,0,0],[.52,0,PI]]);match.lead();room.snap=true}match.birds=k;match.w.sup=k.map(x=>ROOSTERS[x].super);setBirds(...k);showBird(0,shot!=='rival');showBird(1,shot!=='one');banner(who?who.name.toUpperCase():null,who?.hud);app.shot(shot,fresh)},
 shot(n,cut=false){if(room.shot===n&&!cut)return;const far=[room.shot,n].some(x=>!HOME.includes(x));room.cut=cut||far&&!(room.shot==='title');room.shot=n;room.at=real},
 strut(i){const b=match.w.b[i];b.do(display(b,3));b.pose_='busy';shake=.8},
 resume(){setPause(false)},
 applySettings(S){snd.volume(S.volume);shakeOn=S.shake;if(gfx!==S.graphics||!app.set){app.set=true;gfx=S.graphics;const low=gfx==='low',base=low?{mirror:0,ao:0,shafts:0,blur:0}:touchy&&gfx==='auto'?{mirror:0,ao:0,shafts:1,blur:1}:{mirror:1,ao:1,shafts:1,blur:1};Object.assign(FX,base);SHED=['mirror','ao','shafts','blur'].filter(k=>base[k]);slowN=0;ratio=low?1:min(1.5,devicePixelRatio);dirtySize=true}}}
$('resume').onclick=()=>setPause(false);$('restart').onclick=()=>ui.cut(()=>app.start(mode));$('pauseB').onclick=()=>setPause(true);$('quit').onclick=()=>ui.cut(ui.home)
// Rules and moves are written from the same data the referee uses.
$('chargeHint').textContent=`Move in beyond ${MOVES.charge.movingFrom} m to charge. Beyond ${MOVES.charge.autoFrom} m a kick always charges.`
const BASIS={local:'West Godavari',report:'Telugu report',tamil:'Tamil Nadu influence',thai:'Thai influence',game:'Game rule'}
$('ruleList').innerHTML=RULES.map(r=>`<li><h3>${r.name} <span class="tag ${r.basis}">${BASIS[r.basis]}</span></h3><p>${r.text}${r.note?' '+r.note:''}${r.src?' '+r.src.map(s=>`<a href="${SRC[s][1]}" target="_blank" rel="noopener">${SRC[s][0]}</a>`).join(', '):''}</p></li>`).join('')
$('names').innerHTML=`Names and colours follow <a href="${SOURCE[1]}" target="_blank" rel="noopener">${SOURCE[0]}</a> and other Telugu guides, which sometimes disagree. Strengths and super moves are invented for this game.`
$('law').textContent='Reach is the longest tested starting distance against a stationary opponent. Contact uses simplified body shapes with up to 6 mm of tolerance. The values are estimates for this game.'
const f=x=>x?x.toFixed(2):'–';$('moveRows').innerHTML=Object.values(MOVES).map(m=>`<tr><th>${m.name}<small>${m.does}</small></th><td>${m.reach?m.reach.toFixed(2)+' m':'–'}</td><td>${f(m.windup)}</td><td>${f(m.active)}</td><td>${f(m.recovery)}</td><td>${m.cost}</td><td>${m.balance?m.balance+(m.hits?' × '+m.hits:''):'–'}</td><td>${m.cooldown}</td><td>${m.answer}</td></tr>`).join('')
// ---------- touch ----------
if(touchy){const J=$('stick');let id=null,o;const mv=e=>{const r=J.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.36),y=(e.clientY-r.top-r.height/2)/(r.height*.36),n=max(1,hypot(x,y));touch.x=abs(x/n)>.25?x/n:0;touch.y=abs(y/n)>.25?-y/n:0;J.firstElementChild.style.transform=`translate(${x/n*30}px,${y/n*30}px)`}
 J.onpointerdown=e=>{id=e.pointerId;J.setPointerCapture(id);mv(e)};J.onpointermove=e=>e.pointerId===id&&mv(e);J.onpointerup=J.onpointercancel=()=>{id=null;touch.x=touch.y=0;J.firstElementChild.style.transform=''}
 document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(b.dataset.k==='guard')touch.guard=true;press(0,b.dataset.k)};b.onpointerup=b.onpointercancel=()=>{if(b.dataset.k==='guard')touch.guard=false}})}
new ResizeObserver(()=>dirtySize=true).observe(stage)
window.bari={snd,get match(){return match},get mode(){return mode},get paused(){return paused},get ratio(){return ratio},get screen(){return ui.screen},get lesson(){return lesson},app,start:app.start,get real(){return real},side,FX,save,ui:()=>ui,room}
setBirds('abrasu','dega');if(touchy)document.body.classList.add('touch');mode='';ui=createUI(app);ui.title();mood(1)
stage.addEventListener('pointerdown',()=>skip());$('pad').addEventListener('pointerdown',()=>skip())
// Hold the black screen until type, textures and the first pictures are ready.
{const t0=performance.now(),fonts=document.fonts.load('900 italic 100px BI').catch(()=>{});let n=0;const go=()=>{if((loaded<2||n++<4)&&performance.now()-t0<9000)return requestAnimationFrame(go);room.at=real;$('boot').classList.add('off')};fonts.then(()=>requestAnimationFrame(go))}
requestAnimationFrame(t=>{last=t;requestAnimationFrame(loop)})
// Build the rest of the flock while nobody is waiting for it.
{const q=KINDS.flatMap(k=>[[k,0],[k,1]]),next=()=>{const n=q.shift();if(!n)return;if(playing()){q.unshift(n);return setTimeout(next,1500)}rooster(...n);setTimeout(next,90)};setTimeout(next,1800)}
