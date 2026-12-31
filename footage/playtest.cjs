// Real playback in Chrome with the network off.
const {chromium}=require('./node_modules/playwright-core'),assert=require('assert');(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu']}),p=await b.newPage({viewport:{width:1440,height:900},offline:true}),err=[],req=[]
p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text()));p.on('request',r=>/^http/.test(r.url())&&req.push(r.url()))
await p.goto('file://'+__dirname+'/BARI-footage-replay.html');await p.waitForTimeout(1500)
const run=async r=>{await p.evaluate(()=>window.replay.go(30));await p.click(`[data-rate="${r}"]`);const q=p.evaluate(()=>new Promise(res=>{let n=0,t0=performance.now(),worst=0,l=t0;const f=t=>{n++;worst=Math.max(worst,t-l);l=t;if(window.replay.playing||n<5)requestAnimationFrame(f);else res({seconds:(performance.now()-t0)/1000,fps:n/((performance.now()-t0)/1000),worst})};requestAnimationFrame(f)}));await p.click('#play');return q}
const one=await run(1),half=await run('.5');console.log('1x',one,'\n0.5x',half);assert(Math.abs(one.seconds-6.44)<.35&&Math.abs(half.seconds-12.88)<.5)
assert.equal(await p.textContent('#play'),'Replay');await p.click('#play');await p.waitForTimeout(300);assert.equal(await p.textContent('#play'),'Pause');await p.keyboard.press('Space');assert.equal(await p.textContent('#play'),'Play')
await p.evaluate(()=>window.replay.go(35));await p.keyboard.press('ArrowRight');assert(Math.abs(await p.evaluate(()=>window.replay.t)-35.04)<1e-6)
for(const c of ['ring','orbit','source']){await p.click(`[data-cam="${c}"]`);assert.equal(await p.getAttribute(`[data-cam="${c}"]`,'aria-pressed'),'true')}
const bx=await p.locator('#gl').boundingBox();await p.mouse.move(600,300);await p.mouse.down();await p.mouse.move(700,260,{steps:5});await p.mouse.up();assert.equal(await p.getAttribute('[data-cam="orbit"]','aria-pressed'),'true')
await p.click('#marks');assert.equal(await p.getAttribute('[data-cam="source"]','aria-pressed'),'true');await p.waitForSelector('#ov',{state:'visible',timeout:2000})
await p.click('#about');assert(await p.isVisible('#notes'));await p.click('#close');assert(!(await p.isVisible('#notes')))
assert.equal(await p.getAttribute('#src','href'),'https://www.youtube.com/watch?v=uy_JKqa55Us&t=35s')
await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
assert.deepEqual(err,[]);assert.deepEqual(req,[]);console.log('playback, keys, cameras, points, notes, mobile width: passed. Errors 0, network requests 0');await b.close()})()
