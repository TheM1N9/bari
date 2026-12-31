import {setup,resize,picture} from './stage.js'
import {T as worldTime,LENGTH,SHOTS,shoot,film,speed} from './film.js'
import {V,clamp} from './solve.js'
const $=id=>document.getElementById(id),canvas=$('gl');let invalidate=()=>{}
const R=setup(canvas,window.ART,()=>invalidate())
const fade=f=>Math.min(1,f/.7)*Math.min(1,Math.max(0,(LENGTH-f)/1.0))
const step=(f,free,asp)=>({t:worldTime(f),f,aim:cam=>free?free(cam,asp):shoot(cam,f,asp)})
// Film render: n sub-frames across a 180 degree shutter, never blurring across a cut.
window.renderFrame=(f,fps,n)=>{const w=canvas.width,h=canvas.height,cut=SHOTS.filter(s=>s.a<=f+1e-6).at(-1),L=[];for(let i=0;i<n;i++)L.push(step(clamp(f+(n>1?(i+.5)/n-.5:0)*.5/fps,cut.a+1e-4,Math.min(LENGTH,cut.b-1e-4)),null,w/h));picture(L,{f,fade:fade(f)})}
window.setSize=(w,h)=>resize(w,h,1);window.LENGTH=LENGTH;window.film={film,worldTime,SHOTS,speed}
if(!window.HEADLESS)import('./player.js').then(m=>m.start({onReady:fn=>invalidate=fn,canvas,picture,step,resize,LENGTH,fade,film,worldTime,SHOTS}))
