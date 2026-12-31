import {V,clamp} from './solve.js'
import {state} from './film.js'
export function start({onReady,canvas,picture,step,resize,LENGTH,fade}){
 const $=id=>document.getElementById(id),au=$('au'),stage=$('stage');let f=.0,play=false,last=0,free=false,az=.93,el=.12,dist=2.3,ratio=Math.min(1.5,devicePixelRatio),slow=0,drag=null,dirty=true,opening=true,hideTimer
 onReady(()=>dirty=true)
 const chapter=$('chapter'),chapters=[...chapter.options].map(o=>+o.value)
 const wake=()=>{document.body.classList.remove('idle');clearTimeout(hideTimer);hideTimer=setTimeout(()=>document.body.classList.add('idle'),2200)}
 addEventListener('pointermove',wake)
 addEventListener('pointerdown',wake)
 document.querySelector('footer').addEventListener('click',e=>{
  if(e.target.tagName==='BUTTON'&&e.detail>0)e.target.blur()
 })
 addEventListener('keydown',wake)
 const mid=t=>state(0,t).p.add(state(1,t).p).multiplyScalar(.5),smooth=V(0,.3,0)
 const orbit=asp=>cam=>{
  const r=dist
  cam.aspect=asp;cam.fov=360/Math.PI*Math.atan(Math.tan(Math.PI/10)*Math.max(1,(16/9)/asp));cam.position.set(clamp(smooth.x+r*Math.sin(az)*Math.cos(el),-3.9,3.9),Math.max(.06,.32+r*Math.sin(el)),clamp(smooth.z+r*Math.cos(az)*Math.cos(el),-3.9,3.9));cam.up.set(0,1,0);cam.lookAt(smooth.x,.32,smooth.z);cam.updateProjectionMatrix();cam.updateMatrixWorld();return{focus:smooth.clone().setY(.3),ap:.0025}}
 const fit=()=>{resize(Math.max(2,stage.clientWidth),Math.max(2,stage.clientHeight),ratio);dirty=true};fit();new ResizeObserver(fit).observe(stage);let heard=-1,quiet=0
 const ui=()=>{$('play').textContent=play?'Pause':f>=LENGTH-.02?'Watch again':'Play';document.body.classList.toggle('playing',play);$('big').hidden=!opening;document.body.classList.toggle('opening',opening);wake()}
 const go=x=>{opening=false;f=clamp(x,0,LENGTH);au.currentTime=Math.min(f,(au.duration||LENGTH)-.01);dirty=true;ui()}
 const toggle=async()=>{opening=false;if(play){play=false;au.pause()}else{if(f>=LENGTH-.02)go(0);play=true;ui();try{au.currentTime=f;await au.play()}catch{}}ui()}
 $('play').onclick=$('big').onclick=toggle;$('scrub').max=LENGTH;$('scrub').oninput=e=>go(+e.target.value)
 $('mute').onclick=()=>{au.muted=!au.muted;$('mute').textContent=au.muted?'Sound off':'Sound on'}
 chapter.onchange=()=>{go(+chapter.value);chapter.blur()}
 chapter.onblur=()=>dirty=true
 if(matchMedia('(pointer:coarse)').matches)$('hint').textContent='Drag to orbit'
 const setFree=v=>{if(opening)go(38);free=v;$('free').setAttribute('aria-pressed',v);$('hint').hidden=!v;dirty=true};$('free').onclick=()=>setFree(!free)
 $('full').hidden=!document.fullscreenEnabled
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 document.onfullscreenchange=()=>$('full').textContent=document.fullscreenElement?'Exit full screen':'Full screen'
 addEventListener('keydown',e=>{
  if(e.target===chapter)return
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
  if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
   e.preventDefault()
   go(f+(e.code==='ArrowRight'?1:-1)*(e.shiftKey?1:1/60))
  }
 })
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,az,el,0];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(!drag)return;const x=e.clientX-drag[0],y=e.clientY-drag[1];if(Math.hypot(x,y)>5)drag[4]=1;if(!drag[4])return;if(!free)setFree(true);az=drag[2]-x*.006;el=clamp(drag[3]+y*.005,-.07,1.2);dirty=true}
 canvas.onpointerup=()=>{if(drag&&!drag[4])toggle();drag=null};canvas.onpointercancel=()=>drag=null
 canvas.addEventListener('wheel',e=>{if(!free)return;e.preventDefault();dist=clamp(dist*Math.exp(e.deltaY*.001),.7,3.4);dirty=true},{passive:false})
 const loop=now=>{const dt=Math.min(.1,(now-last)/1000);last=now
  if(play){ // the soundtrack is the clock; coast between its updates
   f+=dt;quiet=au.currentTime===heard?quiet+dt:0;heard=au.currentTime;if(!au.paused&&au.readyState>2&&quiet<.25){const d=au.currentTime-f;f+=Math.abs(d)>.12?d:d*.06}
   if(f>=LENGTH){f=LENGTH;play=false;au.pause();ui()}dirty=true
   slow=dt>.024?slow+1:Math.max(0,slow-.5);if(slow>40&&ratio>.6){ratio*=.8;slow=0;fit()}}
  if(dirty&&stage.clientWidth&&stage.clientHeight){
   dirty=false
   const frame=opening?38:f,aspect=stage.clientWidth/stage.clientHeight
   const s=step(frame,null,aspect),m=mid(s.t)
   smooth.lerp(V(m.x,.3,m.z),play?1-Math.exp(-5*dt):1)
   if(free)s.aim=orbit(aspect)
   picture([s],{f:frame,fade:opening||(!play&&f<.7)?1:fade(f)})
   $('scrub').value=f
   $('time').textContent='0:'+String(f>=LENGTH?Math.round(LENGTH):Math.floor(f)).padStart(2,'0')
   if(document.activeElement!==chapter)chapter.selectedIndex=chapters.findLastIndex(t=>f>=t)
  }
  requestAnimationFrame(loop)}
 window.player={go,toggle,get f(){return f},get play(){return play},get ratio(){return ratio},setFree,orbit:(a,e,d)=>{az=a;el=e;dist=d;setFree(true)}}
 ui();requestAnimationFrame(loop)
}
