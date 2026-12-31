// Screens: home, rooster choice, ladder, results, settings. The game itself lives in main.js.
import {ROOSTERS,KINDS,NAMES_SRC} from './roosters.js'
import {MOVES} from './rules.js'
import {save,keep,wipe} from './save.js'
import * as snd from './sound.js'
import {svg} from './logo.js'
const $=id=>document.getElementById(id),face=k=>`<img src="${window.FACE[k]||''}" alt="" draggable="false">`
export const DAYS=[['Bhogi','Day one'],['Bhogi','Day one'],['Sankranti','Day two'],['Sankranti','Day two'],['Kanuma','The final']],TOUGH=[0,.25,.5,.8,1.1]
const TRAITS=[['power','Power'],['tough','Toughness'],['speed','Speed'],['wind','Stamina']]
// app: {start(mode,opts), room(kinds,shot,name), strut(i), touchy, applySettings()}
export function createUI(app){
 let screen='home',pick=null,back=null
 const screens=['title','home','pick','ladder','end','pause'],show=id=>{screens.forEach(s=>$(s).hidden=s!==id);screen=id;document.body.dataset.screen=id||'fight';if(id&&!app.touchy)setTimeout(()=>{const s=$(id);if(!s.hidden&&!s.contains(document.activeElement))(s.querySelector('[data-first]')||s.querySelector('button:not([hidden])'))?.focus({preventScroll:true})},30)}
 // A blade of colour crosses the screen and the next scene is behind it.
 let busy=false;const cut=fn=>{if(busy)return;busy=true;const c=$('cut');c.classList.remove('go');void c.offsetWidth;c.classList.add('go');snd.ui('cut');setTimeout(()=>{fn();busy=false},330);setTimeout(()=>c.classList.remove('go'),760)}
 const flash=()=>{const f=$('flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go')}
 // ---------- title ----------
 const pair=()=>{const i=Math.max(0,KINDS.indexOf(save.last));return[KINDS[i],KINDS[(i+3)%8]]}
 function title(){app.room(pair(),'title');$('press').textContent=app.touchy?'Tap to start':'Press any key';show('title')}
 function enter(){if(screen!=='title')return;snd.wake().then?.(()=>snd.ui('slam'));flash();home()}
 $('title').onclick=enter;document.querySelector('.mark').innerHTML=svg
 let at='';document.querySelectorAll('#home .menu button').forEach(b=>{b.onpointerenter=e=>{if(e.pointerType==='mouse')b.focus({preventScroll:true})};b.addEventListener('focus',()=>{if(screen!=='home'||at===b.dataset.shot)return;if(at)snd.ui();at=b.dataset.shot;$('homeD').textContent=b.dataset.say;app.shot(at)})})
 const hide=()=>{show(null);document.activeElement?.blur?.()}
 // ---------- home ----------
 function home(){at='';$('goDuel').hidden=app.touchy;const L=save.ladder,first=save.learned?'goLadder':'goLearn';app.room(pair(),$(first).dataset.shot);$('goLadder').textContent=L?'Continue':'Tournament';$('goLadder').dataset.say=L?`Tournament: ${ROOSTERS[L.kind].name}, match ${L.stage+1} of 5.`:'Five rivals over the three days of Sankranti.';$('goLearn').dataset.say=save.learned?'Practise every move again.':'New here? Learn every move in about three minutes.'
  document.querySelectorAll('#home .menu button').forEach(b=>b.removeAttribute('data-first'));$(first).setAttribute('data-first','');$('homeD').textContent=$(first).dataset.say;const M=$('goLearn').parentElement;save.learned?M.insertBefore($('goLearn'),$('goWatch')):M.prepend($('goLearn'));const r=save.record;$('record').innerHTML=r.wins+r.losses?`<b>${r.wins} won, ${r.losses} lost</b>Best streak ${r.best}`:'';show('home')}
 // ---------- choosing ----------
 function cards(){$('cards').innerHTML=KINDS.map(k=>`<button class="card" data-kind="${k}" aria-label="${ROOSTERS[k].name}">${face(k)}<span>${ROOSTERS[k].name}</span>${save.cleared[k]?'<i class="won" title="Won the ladder">★</i>':''}<em class="m0">1</em><em class="m1">2</em></button>`).join('');$('cards').querySelectorAll('.card').forEach(c=>{const i=KINDS.indexOf(c.dataset.kind);c.onpointerenter=e=>{if(e.pointerType==='mouse')hover(turn(),i)};c.onfocus=()=>{if(pick&&!app.touchy&&pick.mode!=='duel')hover(turn(),i)};c.onclick=()=>{const p=turn();if(app.touchy&&pick.at[p]!==i)return hover(p,i);hover(p,i);confirm(p)}})}
 const turn=()=>pick.ready[0]?1:0,sides=()=>pick.mode==='ladder'?1:2
 function choose(mode){const last=Math.max(0,KINDS.indexOf(save.last)),other=(last+1)%8;pick={mode,at:[last,other],ready:[false,false]};cards();look();show('pick');draw();if(!app.touchy)setTimeout(()=>$('cards').children[last]?.focus({preventScroll:true}),40)}
 const look=()=>{const k=pick.at.map(i=>KINDS[i]),two=pick.mode==='duel'||sides()===2&&pick.ready[0]&&pick.ready[1];app.room(k,two?'pair':sides()===2&&pick.ready[0]?'rival':'one',two?null:ROOSTERS[k[turn()&&sides()===2?1:0]])}
 function spec(p){const k=KINDS[pick.at[p]],r=ROOSTERS[k],m=MOVES[r.super],own=pick.mode==='duel'?`Player ${p+1}`:p?'Rival':pick.mode==='watch'?'First bird':'Your rooster';return`<small class="own">${own}</small><h3>${r.name}</h3><h4>${r.title}. ${r.style}</h4><dl>${TRAITS.map(([t,n])=>`<dt>${n}</dt><dd><i style="--v:${Math.round((r.trait[t]-.80)/.45*100)}%"></i></dd>`).join('')}</dl><p class="sup"><b>${m.name}</b>${m.does}</p>`}
 function draw(){const n=sides(),two=n===2&&(pick.mode==='duel'||pick.ready[0]);$('spec0').innerHTML=spec(0);$('spec1').hidden=!two;if(two)$('spec1').innerHTML=spec(1);const sung=pick.mode==='duel'||pick.ready[1]?-1:pick.ready[0]&&n===2?1:0;$('spec0').classList.toggle('sung',sung===0);$('spec1').classList.toggle('sung',sung===1);$('spec0').classList.toggle('ok',pick.ready[0]);$('spec1').classList.toggle('ok',pick.ready[1])
  $('pickT').textContent=pick.mode==='duel'?'Choose your roosters':pick.ready[0]?pick.mode==='watch'?'Choose the other bird':'Choose your rival':'Choose your rooster';$('levels').hidden=!(pick.ready[0]&&(pick.mode==='solo'||pick.mode==='watch'));$('pickKeys').innerHTML=app.touchy?'Tap once to look, again to choose':pick.mode==='duel'?'Player 1: <kbd>A</kbd> <kbd>D</kbd> then <kbd>F</kbd>. Player 2: <kbd>←</kbd> <kbd>→</kbd> then <kbd>J</kbd>':'Arrow keys to look, <kbd>Enter</kbd> to choose'
  document.querySelectorAll('.card').forEach((c,i)=>{c.classList.toggle('p0',pick.at[0]===i);c.classList.toggle('p1',two&&pick.at[1]===i);c.classList.toggle('r0',pick.ready[0]&&pick.at[0]===i)})}
 function hover(p,i){if(!pick||screen!=='pick'||pick.ready[p]||p>=sides())return;i=(i+8)%8;if(pick.at[p]===i)return;pick.at[p]=i;snd.ui();look();draw()}
 function confirm(p){if(!pick||pick.ready[p]||p>=sides())return;pick.ready[p]=true;if(p===0&&pick.mode!=='duel'&&pick.at[1]===pick.at[0])pick.at[1]=(pick.at[0]+1)%8;snd.ui('pick');flash();look();app.strut(p);draw();if(!pick.ready[1]&&sides()>1&&pick.mode!=='duel'&&!app.touchy)$('cards').children[pick.at[1]].focus({preventScroll:true});if(p===0){save.last=KINDS[pick.at[0]];keep()}
  if(pick.ready[0]&&(sides()===1||pick.ready[1])){const P=pick;pick={...pick,done:true};setTimeout(()=>{if(screen!=='pick')return;cut(()=>{const birds=P.at.map(i=>KINDS[i]);pick=null;if(P.mode==='ladder'){save.ladder={kind:birds[0],stage:0,order:rivals(birds[0])};keep();ladder()}else app.start(P.mode,{birds})})},900)}}
 const rivals=k=>{const a=KINDS.filter(x=>x!==k);for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,5)}
 $('random').onclick=()=>{const p=turn();if(pick&&!pick.ready[p]){hover(p,(pick.at[p]+1+(Math.random()*7|0))%8);confirm(p)}}
 document.querySelectorAll('[data-level]').forEach(b=>{b.onclick=()=>{save.level=b.dataset.level;keep();lv()}});const lv=()=>document.querySelectorAll('[data-level]').forEach(q=>q.setAttribute('aria-pressed',q.dataset.level===save.level));lv()
 // ---------- ladder ----------
 function ladder(){const L=save.ladder;const X=ROOSTERS[L.order[L.stage]];app.room([L.kind,L.order[L.stage]],'tower');$('ladT').innerHTML=`<small>${DAYS[L.stage][1]}, match ${L.stage+1} of 5</small>${DAYS[L.stage][0]}`;$('ladNew').hidden=!L.stage;$('ladS').textContent=`${ROOSTERS[L.kind].name} against ${X.name}, ${X.title.toLowerCase()}. ${X.style}.`
  $('path').innerHTML=L.order.map((k,i)=>`<li class="${i<L.stage?'past':i===L.stage?'now':''}">${face(k)}<div><b>${i<=L.stage?ROOSTERS[k].name:'?'}</b><small>${i<L.stage?'Beaten':DAYS[i][0]}</small></div></li>`).join('');show('ladder')}
 $('ladGo').onclick=()=>{snd.ui('go');cut(()=>{const L=save.ladder;app.start('ladder',{birds:[L.kind,L.order[L.stage]],cpu:TOUGH[L.stage]})})}
 $('ladNew').onclick=()=>cut(()=>{save.ladder=null;keep();choose('ladder')})
 // ---------- results ----------
 function end(mode,m,how){const i=m.champion,k=m.birds,you=mode==='solo'||mode==='ladder',won=i===0,R=save.record;let t=mode==='duel'?`Player ${i+1} wins`:you?(won?'Victory':'Defeat'):`${ROOSTERS[k[i]].name} wins`,sub=`${m.score[0]} to ${m.score[1]}. ${how}`
  if(you){if(won){R.wins++;R.streak++;R.best=Math.max(R.best,R.streak)}else{R.losses++;R.streak=0}}
  let next='Rematch',champ=false;if(mode==='ladder'){if(won){save.ladder.stage++;if(save.ladder.stage>=5){champ=true;save.cleared[k[0]]=1;save.ladder=null}}next=champ?'New ladder':won?'Next rival':'Try again'}keep()
  if(champ){t='Champion';sub=`${ROOSTERS[k[0]].name} beat all five rivals over Bhogi, Sankranti and Kanuma.`}
  $('endT').textContent=t;$('endS').textContent=sub;const T=m.tally,row=(n,f)=>`<tr><td>${f(T[0])}</td><th>${n}</th><td>${f(T[1])}</td></tr>`
  $('stats').innerHTML=`<thead><tr><td>${ROOSTERS[k[0]].name}</td><th></th><td>${ROOSTERS[k[1]].name}</td></tr></thead><tbody>${row('Hits landed',t=>t.hits)}${row('Best combo',t=>t.best)}${row('Knockdowns',t=>t.downs)}${row('Supers used',t=>t.supers)}</tbody>`
  $('again').textContent=next;$('change').hidden=mode==='ladder'&&!champ;$('again').onclick=()=>{snd.ui('go');cut(()=>mode==='ladder'?(save.ladder?ladder():choose('ladder')):app.start(mode,{birds:k}))};$('change').onclick=()=>cut(()=>choose(mode));show('end')}
 function learned(){save.learned=true;keep();$('endT').textContent='Ready';$('endS').textContent='You know every move. The festival is waiting.';$('stats').innerHTML='';$('again').textContent='Enter the tournament';$('again').onclick=()=>cut(()=>choose('ladder'));$('change').hidden=true;show('end')}
 // ---------- settings ----------
 const S=save.settings,sync=()=>{$('vol').value=S.volume*100;$('volN').textContent=Math.round(S.volume*100)+'%';$('shakeB').setAttribute('aria-checked',S.shake);document.querySelectorAll('[data-gfx]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gfx===S.graphics));app.applySettings(S);keep()}
 $('vol').oninput=e=>{S.volume=e.target.value/100;sync()};$('vol').onchange=()=>snd.ui('go');$('shakeB').onclick=()=>{S.shake=!S.shake;sync()};document.querySelectorAll('[data-gfx]').forEach(b=>b.onclick=()=>{S.graphics=b.dataset.gfx;sync()})
 $('wipe').onclick=()=>{if($('wipe').dataset.sure){wipe();delete $('wipe').dataset.sure;$('wipe').textContent='Progress erased';if(screen==='home')home()}else{$('wipe').dataset.sure=1;$('wipe').textContent='Erase everything?'}};sync()
 const openD=id=>{snd.ui();delete $('wipe').dataset.sure;$('wipe').textContent='Erase progress';$(id).showModal();$(id).scrollTop=0}
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{b.closest('dialog')?.close();openD(b.dataset.open)});document.querySelectorAll('dialog').forEach(d=>{d.querySelector('.x').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}})
 const wake=f=>()=>{snd.wake();snd.ui('go');cut(f)}
 $('goLadder').onclick=wake(()=>save.ladder?ladder():choose('ladder'));$('goSolo').onclick=wake(()=>choose('solo'));$('goDuel').onclick=wake(()=>choose('duel'));$('goLearn').onclick=wake(()=>app.start('learn',{birds:[save.last,save.last==='abrasu'?'dega':'abrasu']}));$('goWatch').onclick=wake(()=>choose('watch'))
 document.querySelectorAll('[data-home]').forEach(b=>b.onclick=()=>cut(home))
 // ---------- moving around without a mouse ----------
 const box=e=>{const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},root=()=>document.querySelector('dialog[open]')||(screen&&$(screen))
 function nav(dx,dy){const R=root();if(!R)return;if(R.id==='vol')return;const a=[...R.querySelectorAll('button,input,a')].filter(e=>e.offsetParent&&!e.disabled),c=document.activeElement;if(!a.includes(c)){(R.querySelector('[data-first]')||a[0])?.focus();return}
  if(c.type==='range'&&dx){c.value=+c.value+dx*10;c.oninput({target:c});c.onchange();return}
  const[x,y]=box(c);let b=null,bs=1e9;for(const e of a){if(e===c)continue;const[p,q]=box(e),u=(p-x)*dx+(q-y)*dy,v=dy&&e.parentElement===c.parentElement&&c.closest('.menu')&&innerHeight>480?0:Math.abs((p-x)*dy)+Math.abs((q-y)*dx);if(u<6)continue;const s=u+v*2.2;if(s<bs){bs=s;b=e}}if(b){b.focus();snd.ui()}}
 function goBack(){const d=document.querySelector('dialog[open]');if(d)return d.close();if(busy)return;if(screen==='pick'){snd.ui('back');if(pick&&!pick.done&&pick.ready[0]&&pick.mode!=='duel'){pick.ready[0]=false;look();draw()}else if(!pick?.done)cut(home)}else if(screen==='ladder'||screen==='end')cut(home);else if(screen==='home')title()}
 $('pickBack').onclick=goBack
 const DIR={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]}
 // Returns true when a screen used the key.
 function key(e){if(busy)return true;if(!screen&&!document.querySelector('dialog[open]'))return false;if(screen==='title'){if(!e.repeat)enter();return true}if(e.code==='Escape'&&!document.querySelector('dialog[open]')&&screen!=='pause'){goBack();return true}
  if(screen==='pick'&&pick&&!document.querySelector('dialog[open]')){const cols=Math.round($('cards').offsetWidth/($('cards').firstElementChild.offsetWidth+6)),st=([x,y])=>x+y*cols
   if(pick.mode==='duel'){const p=e.code.startsWith('Arrow')||['KeyJ','KeyI','KeyL','KeyK'].includes(e.code)?1:0;if(DIR[e.code]){const s=st(DIR[e.code]);if(Math.abs(s)<8)hover(p,pick.at[p]+s);return true}if(['KeyF','KeyG','KeyH','Space'].includes(e.code)){confirm(0);return true}if(['KeyJ','KeyI','KeyL','KeyK','Enter'].includes(e.code)){confirm(1);return true}return false}
   const p=turn();if(DIR[e.code]&&(document.activeElement===document.body||document.activeElement.closest('#cards'))){const s=st(DIR[e.code]);if(Math.abs(s)<8&&!(DIR[e.code][1]&&cols>=8)){hover(p,pick.at[p]+s);$('cards').children[pick.at[p]].focus();return true}if(DIR[e.code][1]){nav(...DIR[e.code]);return true}}if(e.code==='KeyF'){confirm(p);return true}}
  if(DIR[e.code]&&!(e.target.type==='range'&&DIR[e.code][0])){nav(...DIR[e.code]);return true}if(e.code==='KeyF'){document.activeElement?.click?.();return true}return false}
 // Gamepads: p is the pad's player, k is left/right/up/down/ok/back.
 function pad(p,k){if(busy)return;if(screen==='title')return enter();const d={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[k];if(screen==='pick'&&pick&&!document.querySelector('dialog[open]')){const q=pick.mode==='duel'?p:turn(),cols=Math.round($('cards').offsetWidth/($('cards').firstElementChild.offsetWidth+6));if(d){const s=d[0]+d[1]*cols;if(Math.abs(s)<8)hover(q,pick.at[q]+s)}else if(k==='ok')confirm(q);else goBack();return}
  if(d)nav(...d);else if(k==='ok'){if(document.activeElement===document.body)nav(0,1);else document.activeElement.click()}else screen==='pause'?app.resume():goBack()}
 return{title,home,cut,flash,get busy(){return busy},choose,ladder,end,learned,hide,show,key,pad,get screen(){return screen}}
}
export const SOURCE=NAMES_SRC
