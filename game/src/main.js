import {setup,resize,picture,place,emit,cam,cheer as crowdUp,FX} from './stage.js'
import {Match,reseed,blank} from './game.js'
import {between,HZ,sm,mix} from './sim.js'
import {need,PUSH} from './moves.js'
import {MOVES,BOUT,RULES,SRC} from './rules.js'
import {V,clamp,rad} from './solve.js'
import * as snd from './sound.js'
const $=id=>document.getElementById(id),{sin,cos,PI,min,max,exp,abs,hypot,tan,atan2}=Math,NAME=['Pale bird','Red bird']
const canvas=$('gl'),stage=$('stage');let ratio=min(1.5,devicePixelRatio),dirtySize=true
setup(canvas,window.ART,()=>{})
// ---------- match state ----------
let victoryTimer,match,mode='menu',level='normal',paused=false,acc=0,last=0,real=0,warp={until:0,s:1},slowSeen=0,shake=0,side=V(0,0,1),mid=V(0,.3,0),dist=2.4,camT={az:0,d:1,y:0,fov:0,next:0},zoom=1
reseed(Date.now()&0xffffff)
const newMatch=cpu=>{
 clearTimeout(victoryTimer)
 warp={until:0,s:1};acc=shake=slowSeen=bigT=lastCount=0;camera.on=false
 $('call').hidden=true
 match=new Match();match.onlog=onlog;match.start({cpu});camT.next=0;side.set(0,0,1);seen=0;callouts.forEach(c=>c.t=0);bars.forEach(b=>b.lag=100)}
// ---------- input ----------
const KEYS={KeyW:[0,'up'],KeyS:[0,'down'],KeyA:[0,'left'],KeyD:[0,'right'],KeyF:[0,'peck'],KeyG:[0,'wing'],KeyH:[0,'kick'],Space:[0,'jump'],KeyQ:[0,'guard'],
 ArrowUp:[1,'up'],ArrowDown:[1,'down'],ArrowLeft:[1,'left'],ArrowRight:[1,'right'],KeyJ:[1,'peck'],KeyK:[1,'wing'],KeyL:[1,'kick'],KeyI:[1,'jump'],KeyU:[1,'guard'],Numpad1:[1,'peck'],Numpad2:[1,'wing'],Numpad3:[1,'kick'],Numpad0:[1,'jump'],NumpadEnter:[1,'guard']}
const held=[{},{}],touch={x:0,y:0,on:false},padWas=[{},{}],ACT=['peck','wing','kick','jump','guard']
const press=(p,k)=>{if(!match||mode==='menu'||mode==='watch'||paused)return;match.inputs[p].press[k]=true}
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(document.querySelector('dialog[open]'))return
 if(e.code==='Escape'||e.code==='KeyP'){if(mode!=='menu'){e.preventDefault();setPause(!paused)}return}
 const k=KEYS[e.code];if(!k||mode==='menu'||paused)return;e.preventDefault();if(e.repeat)return;const p=mode==='solo'?0:k[0];held[p][k[1]]=true;if(ACT.includes(k[1]))press(p,k[1])})
addEventListener('keyup',e=>{const k=KEYS[e.code];if(k){held[0][k[1]]&&(mode==='solo'||k[0]===0)&&(held[0][k[1]]=false);held[k[0]][k[1]]=false}})
addEventListener('blur',()=>{held[0]={};held[1]={};if(mode==='duel'||mode==='solo')setPause(true)})
function readInputs(){
 const pads=[...(navigator.getGamepads?.()||[])].filter(Boolean)
 for(let p=0;p<2;p++){const h=held[p],o=match.inputs[p];let x=(h.right?1:0)-(h.left?1:0),y=(h.up?1:0)-(h.down?1:0),g=!!h.guard
  // One pad belongs to player one when alone, otherwise to player two, so keyboard and pad can share.
  const pad=mode==='solo'?(p===0?pads[0]:null):pads.length>1?pads[p]:p===1?pads[0]:null
  if(pad){const b=pad.buttons.map(b=>b.pressed),ax=pad.axes;if(hypot(ax[0],ax[1])>.28){x=ax[0];y=-ax[1]}if(b[14])x=-1;if(b[15])x=1;if(b[12])y=1;if(b[13])y=-1;const m={peck:b[2],wing:b[3],kick:b[1],jump:b[0],guard:b[4]||b[5]||b[6]||b[7]};for(const k in m){if(m[k]&&!padWas[p][k])press(p,k);padWas[p][k]=m[k]}g||=m.guard;if(b[9]&&!padWas[p].start&&!document.querySelector('dialog[open]'))setPause(!paused);padWas[p].start=b[9]}
  else padWas[p]={}
  if(p===0&&touch.on){x=touch.x;y=touch.y;g||=!!touch.guard}
  // Screen directions become towards, away and around.
  const b=match.w.b[p],[a,c]=b.dir(),wx=side.z*x-side.x*y,wz=-side.x*x-side.z*y;o.mx=clamp(wx*a+wz*c,-1,1);o.my=clamp(wx*-c+wz*a,-1,1);if(abs(o.mx)<.2)o.mx=0;if(abs(o.my)<.2)o.my=0;o.guard=g}
}
// ---------- scores and callouts ----------
const bars=[0,1].map(i=>({bal:$('bal'+i),lagE:$('lag'+i),sta:$('sta'+i),say:$('say'+i),pips:$('pip'+i),lag:100})),callouts=[{t:0},{t:0}];let seen=0,bigT=0
const say=(i,t,c='')=>{callouts[i].t=1.15;bars[i].say.textContent=t;bars[i].say.className='say '+c},big=(t,s='',d=1.3,sub='')=>{bigT=d;$('big').textContent=t;$('big').className=s;$('sub').textContent=sub;$('call').hidden=false}
function onlog(e){
 if(e.type==='hit'){const n=MOVES[e.move].name;say(e.by,(e.counter?'Counter ':'')+(e.counter?n.toLowerCase():n)+(e.chain>1?' ×'+e.chain:''),e.counter?'hot':'');if(e.blocked)say(1-e.by,'Braced');if(e.level==='down')warp={until:real+.75,s:.24};shake=max(shake,e.loss/22)}
 if(e.type==='warning'&&e.n<BOUT.warnings)say(e.by,`Warning ${e.n} of ${BOUT.warnings}: attack`,'hot')
 if(e.type==='rise')say(e.by,'Up again')
 if(e.type==='win'&&e.by<0){if(mode!=='menu')big('Round drawn','',3,'Both birds refused to fight. Replaying the round');return}
 if(e.type==='win'){warp={until:real+1.0,s:.20};const how={'over the line':NAME[1-e.by]+' left the ring','third knockdown':'Third knockdown','beak on the ground':NAME[1-e.by]+'’s beak touched the ground','refused to fight':NAME[1-e.by]+' refused to fight','more balance at time':'Time. '+NAME[e.by]+' had more balance','next hit after time':'Next hit after time'}[e.how]||e.how
  if(mode!=='menu')victoryTimer=setTimeout(()=>big(match.score[e.by]>=BOUT.wins?NAME[e.by]+' wins the match':NAME[e.by]+' wins the round','c'+e.by,3.4,how),700);snd.cheer(.95);crowdUp(1.1)}
}
let phase='',lastCount=0,lastSec=0
function hud(dt){
 const m=match,r=m.w.ref;if(m.phase!==phase){phase=m.phase;if(phase==='intro'&&mode!=='menu')big('Round '+m.round,'',1.7,m.round>1?'Water break over':'First to '+BOUT.wins);if(phase==='fight'&&mode!=='menu')big('Fight','',.8);if(phase==='done'){if(mode==='menu'||mode==='watch')newMatch([level,level]);else $('end').hidden=false,$('endT').textContent=NAME[m.champion]+' wins '+m.score.join(' to '),setTimeout(()=>$('again').focus(),50)}}
 r.s.forEach((s,i)=>{const b=bars[i];b.lag=s.bal>b.lag?s.bal:max(s.bal,b.lag-(callouts[1-i].t>.6?0:55*dt));b.bal.style.transform=`scaleX(${s.bal/100})`;b.lagE.style.transform=`scaleX(${b.lag/100})`;b.sta.style.transform=`scaleX(${s.sta/100})`;b.sta.classList.toggle('low',s.sta<18);b.pips.dataset.n=m.score[i];callouts[i].t-=dt;b.say.style.opacity=callouts[i].t>0?min(1,callouts[i].t*4):0})
 const sec=Math.ceil(m.clock);if(sec!==lastSec){lastSec=sec;$('clock').textContent=sec;$('clock').classList.toggle('low',sec<=10&&m.phase==='fight');if(sec<=5&&sec>0&&m.phase==='fight'&&mode!=='menu')snd.count()}
 const d=r.s.findIndex(s=>s.down);if(d>=0&&m.phase==='fight'){const n=Math.floor(m.w.t-r.s[d].downAt)+1;if(n!==lastCount){lastCount=n;if(mode!=='menu'){big(String(min(n,BOUT.count)),'c'+d,1.05,'');snd.count()}}const b=m.w.b[d],human=!m.brains[d]&&mode!=='menu';$('push').hidden=!human;if(human){$('push').style.setProperty('--k',min(1,(b.mash||0)/need(b)));$('pushT').textContent='Tap any attack to rise'}}
 else{lastCount=0;const L=m.w.lock,h=L&&mode!=='menu'&&m.brains.some(b=>!b);$('push').hidden=!h;if(h){const p=m.brains[0]?1:0;$('push').style.setProperty('--k',mode==='duel'?clamp(.5+(m.w.b[0].push-m.w.b[1].push)/PUSH/2):min(1,m.w.b[p].push/PUSH));$('pushT').textContent='Tap any attack to throw'}}
 if(bigT>0){bigT-=dt;if(bigT<=0)$('call').hidden=true}
 m.w.b.forEach((b,i)=>{const e=hypot(b.x,b.z)>BOUT.ring-.32&&m.phase==='fight';bars[i].bal.parentElement.parentElement.classList.toggle('edge',e)})
}
function events(){const E=match.w.events;for(;seen<E.length;seen++){const e=E[seen];emit(e);const rx=side.z*e.x-side.x*e.z,pan=clamp((rx-(side.z*mid.x-side.x*mid.z))*.6,-.8,.8);if(mode!=='menu'||e.type==='hit')snd.hear(mode==='menu'?{...e,power:(e.power||.5)*.35}:e,pan)
  if(e.type==='hit'&&e.level!=='down'&&real>warp.until)warp={until:real+.025+.075*e.power,s:.05};if(e.type==='refused'&&!match.brains[e.i]&&mode!=='menu')say(e.i,e.why==='not enough stamina'?'Out of stamina':e.why==='must break off'?'Break off':e.why==='rival is down'?'Wait, rival is down':e.why==='cooldown'?'Not ready':e.why==='too far away'?'Too far to lock':'','dim')}
 if(seen>=600||E.length<seen){seen=E.length}}
const trim=()=>{const E=match.w.events;if(E.length>400){E.length=0;seen=0}}
// ---------- camera ----------
const ANG=[[0,1,.36,34],[.55,.95,.20,38],[-.6,1.0,.30,36],[0,.74,.30,34],[.25,1.25,1.25,40],[-.25,.85,.13,40],[1.05,1.05,.45,38]]
function camera(s,dt){
 const asp=stage.clientWidth/stage.clientHeight,A=s[0].p,B=s[1].p,ax=B.x-A.x,az=B.z-A.z,g=hypot(ax,az)||1e-3,show=mode==='menu'||mode==='watch',over=match.phase==='over'||match.phase==='done'
 let px=-az/g,pz=ax/g;if(px*side.x+pz*side.z<0){px=-px;pz=-pz}const k=1-exp(-dt*(g<.42?.6:3.2));side.x+=(px-side.x)*k;side.z+=(pz-side.z)*k;side.y=0;side.normalize()
 let tx=(A.x+B.x)/2,tz=(A.z+B.z)/2,up=max(0,max(A.y,B.y)-.36),ty=.37+.42*up,fov=asp<1?mix(60,40,clamp((asp-.45)/.55)):35,wantD=max(1.86,(g/2+(asp<1?.65:.52))/(tan(fov*rad/2)*asp))+.75*up,yy=.40,ang=0,ap=.0026
 if(over&&match.age>1.1&&match.w.ref.over?.winner>=0){const w=s[match.w.ref.over.winner].p,u=sm(1.1,2.4,match.age);tx=mix(tx,w.x,u);tz=mix(tz,w.z,u);wantD=mix(wantD,asp<1?1.9:1.42,u);ty=mix(ty,.42,u);yy=mix(yy,.34,u);ap=.0045}
 if(match.phase==='intro'&&!show){const u=sm(0,2.5,match.age);ang=mix(-.75,0,u);wantD*=mix(1.18,1,u);yy=mix(.75,yy,u)}
 if(show){if(real>camT.next){camT.i=((camT.i??-1)+1+(Math.random()*3|0))%ANG.length;camT.next=real+3.2+Math.random()*3;camT.cut=true}const q=ANG[camT.i];ang=q[0]+.06*sin(real*.5);wantD=max(1.5,wantD*q[1]);yy=q[2];if(asp>=1)fov=q[3];ap=.0036}
 if(real<warp.until&&warp.s>.1)wantD*=.90
 const cut=camT.cut||!camera.on;camT.cut=false;camera.on=true;const r=cut?1:1-exp(-dt*4.5),rd=cut?1:1-exp(-dt*3);mid.x+=(tx-mid.x)*r;mid.z+=(tz-mid.z)*r;mid.y+=(ty-mid.y)*r;dist+=(min(wantD,3.6)-dist)*(wantD>dist?r:rd);camera.y=cut?yy:camera.y+(yy-camera.y)*rd
 const cx=side.x*cos(ang)+side.z*sin(ang),cz=side.z*cos(ang)-side.x*sin(ang);let x=mid.x+cx*dist,z=mid.z+cz*dist;const R=hypot(x,z),lim=3.72;if(R>lim){x*=lim/R;z*=lim/R}
 shake*=exp(-dt*9);const q=shake*.010;cam.position.set(x+q*sin(real*71),camera.y+q*sin(real*83+1),z+q*sin(real*64+2));cam.fov=2*Math.atan(Math.tan(fov*rad/2)*max(1,wantD/3.6))/rad;cam.aspect=asp;cam.up.set(0,1,0);cam.lookAt(mid.x,mid.y,mid.z)
 // Three.js derives aspect from the full view. Preserve the actual screen
 // dimensions when moving the birds clear of the menu.
 if(mode==='menu'){
  const W=stage.clientWidth,H=stage.clientHeight
  const portrait=asp<=1.1
  cam.setViewOffset(W,H,portrait?0:-Math.min(W*.17,210),portrait?H*.24:0,W,H)
 }else cam.clearViewOffset()
 cam.updateProjectionMatrix();cam.updateMatrixWorld();return{focus:mid.clone(),ap,cut}
}
// ---------- loop ----------
// A machine that cannot keep up loses the costliest effects first, then resolution.
let slowN=0;const SHED=['mirror','ao','shafts','blur']
function loop(now){
 requestAnimationFrame(loop);const raw=(now-last)/1000;last=now;const dt=min(.05,raw);if(!(dt>0))return
 if(dirtySize&&stage.clientWidth){dirtySize=false;resize(stage.clientWidth,stage.clientHeight,ratio)}if(document.hidden)return
 readInputs() // Keep Start responsive even while the simulation is paused.
 if(!paused){real+=dt;const ts=real<warp.until?warp.s:1;acc+=dt*ts*HZ;let n=0;while(acc>=1&&n++<14){match.step();acc--}if(acc>=1)acc=0;events();trim();hud(dt)
  slowSeen+=((ts<.3&&warp.s>.1?1:0)-slowSeen)*min(1,dt*20);const m=match,low=min(...m.w.ref.s.map(s=>s.bal))/100;snd.tick(dt,mode==='menu'?0:m.phase==='fight'?.25+.75*(1-low):0,slowSeen)
  if(raw>.024)slowN++;else slowN=max(0,slowN-.5);if(slowN>45){slowN=0;if(SHED.length)FX[SHED.shift()]=0;else if(ratio>.55){ratio*=.82;dirtySize=true}}}
 const w=match.w,u=clamp(acc),s=[0,1].map(i=>between(w.prev[i],w.now[i],u));place(s,w.t-(1-u)/HZ,real,paused?0:dt);picture(camera(s,paused?0:dt),{f:real,fade:1,dt:paused?0:dt})
}
// ---------- screens ----------
const show=(id,v)=>{$(id).hidden=!v}
function setMode(m){mode=m;document.body.dataset.mode=m;show('menu',m==='menu');show('hud',m!=='menu');show('end',false);show('pause',false);show('call',false);paused=false;held[0]={};held[1]={};touch.on=touchy&&(m==='solo');show('pad',touch.on);phase='';$('n0').textContent=m==='solo'?'You':m==='duel'?'Player 1':NAME[0];$('n1').textContent=m==='solo'?'Computer':m==='duel'?'Player 2':NAME[1];document.activeElement?.blur()}
function setPause(v){if(mode==='menu'||match.phase==='done')return;paused=v;snd.pause(v);show('pause',v);
 if(v){held[0]={};held[1]={};touch.guard=false;touch.x=touch.y=0;$('stick').firstElementChild.style.transform='';for(const i of match.inputs)i.press={}}
 if(v)$('resume').focus();else document.activeElement?.blur()}
const touchy=matchMedia('(hover:none) and (pointer:coarse)').matches;if(touchy){FX.mirror=0;FX.ao=0;SHED.splice(0,2)}
const begin=m=>{snd.wake();setMode(m);newMatch(m==='solo'?[null,level]:m==='watch'?[level,level]:[null,null])}
$('duel').onclick=()=>begin('duel');$('solo').onclick=()=>begin('solo');$('watch').onclick=()=>begin('watch')
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{level=b.dataset.level;document.querySelectorAll('[data-level]').forEach(q=>q.setAttribute('aria-pressed',q===b))})
$('resume').onclick=()=>setPause(false);$('restart').onclick=()=>begin(mode);$('again').onclick=()=>begin(mode);const home=()=>{setMode('menu');newMatch([level,level])};$('quit').onclick=home;$('home').onclick=home;$('pauseB').onclick=()=>setPause(true)
const mute=()=>{const m=$('mute').getAttribute('aria-pressed')!=='true';$('mute').setAttribute('aria-pressed',m);$('mute').textContent=m?'Sound off':'Sound on';snd.mute(m)};$('mute').onclick=mute
for(const[b,d]of[['howB','how'],['rulesB','rules'],['howP','how'],['rulesP','rules']])$(b).onclick=()=>$(d).showModal();document.querySelectorAll('dialog').forEach(d=>{d.querySelector('.x').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}})
// Rules and moves are written from the same data the referee uses.
$('chargeHint').textContent=`Move in beyond ${MOVES.charge.movingFrom} m to charge. Beyond ${MOVES.charge.autoFrom} m a kick always charges.`
const BASIS={local:'West Godavari',report:'Telugu report',tamil:'Tamil Nadu influence',thai:'Thai influence',game:'Game rule'}
$('ruleList').innerHTML=RULES.map(r=>`<li><h3>${r.name} <span class="tag ${r.basis}">${BASIS[r.basis]}</span></h3><p>${r.text}${r.note?' '+r.note:''}${r.src?' '+r.src.map(s=>`<a href="${SRC[s][1]}" target="_blank" rel="noopener">${SRC[s][0]}</a>`).join(', '):''}</p></li>`).join('')
$('law').textContent='Reach is the longest tested starting distance against a stationary opponent. Contact uses simplified body shapes with up to 6 mm of tolerance. The values are estimates for this game.'
const f=x=>x?x.toFixed(2):'–';$('moveRows').innerHTML=Object.values(MOVES).map(m=>`<tr><th>${m.name}<small>${m.does}</small></th><td>${m.reach?m.reach.toFixed(2)+' m':'–'}</td><td>${f(m.windup)}</td><td>${f(m.active)}</td><td>${f(m.recovery)}</td><td>${m.cost}</td><td>${m.balance?m.balance+(m.hits?' × '+m.hits:''):'–'}</td><td>${m.cooldown}</td><td>${m.answer}</td></tr>`).join('')
// ---------- touch ----------
if(touchy){const J=$('stick');let id=null,o;const mv=e=>{const r=J.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.36),y=(e.clientY-r.top-r.height/2)/(r.height*.36),n=max(1,hypot(x,y));touch.x=abs(x/n)>.25?x/n:0;touch.y=abs(y/n)>.25?-y/n:0;J.firstElementChild.style.transform=`translate(${x/n*30}px,${y/n*30}px)`}
 J.onpointerdown=e=>{id=e.pointerId;J.setPointerCapture(id);mv(e)};J.onpointermove=e=>e.pointerId===id&&mv(e);J.onpointerup=J.onpointercancel=()=>{id=null;touch.x=touch.y=0;J.firstElementChild.style.transform=''}
 document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(b.dataset.k==='guard')touch.guard=true;press(0,b.dataset.k)};b.onpointerup=b.onpointercancel=()=>{if(b.dataset.k==='guard')touch.guard=false}})}
new ResizeObserver(()=>dirtySize=true).observe(stage)
window.bari={get match(){return match},get mode(){return mode},get paused(){return paused},get ratio(){return ratio},begin,get real(){return real},side,FX}
setMode('menu');newMatch(['normal','normal']);requestAnimationFrame(t=>{last=t;requestAnimationFrame(loop)})
