// Two simulated gamepads, and a portrait phone.
const {chromium}=require('./node_modules/playwright-core'),assert=require('assert');(async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--autoplay-policy=no-user-gesture-required']}),p=await b.newPage({viewport:{width:1280,height:720}}),err=[];p.on('pageerror',e=>err.push(e.message))
await p.addInitScript(()=>{const mk=i=>({index:i,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))});window.PADS=[mk(0),mk(1)];navigator.getGamepads=()=>window.PADS});await p.goto('file://'+__dirname+'/BARI-game.html');await p.waitForTimeout(1500);await p.click('#duel');await p.waitForTimeout(3600)
await p.evaluate(()=>{PADS[0].axes[0]=1;PADS[1].axes[0]=-1});await p.waitForFunction(()=>bari.match.w.b[0].dist()<.86,{timeout:5000});await p.evaluate(()=>{PADS[0].axes[0]=0;PADS[1].axes[0]=0;PADS[1].buttons[1].pressed=true});await p.waitForTimeout(350);const bal=await p.evaluate(()=>bari.match.w.ref.s.map(s=>s.bal));assert(bal[0]<100,'pad 2 kick '+bal);await p.evaluate(()=>{PADS[1].buttons[1].pressed=false;PADS[0].buttons[4].pressed=true});await p.waitForTimeout(700);console.log('two gamepads: passed',bal.map(Math.round));
for(const pause of [true,false]){
 await p.evaluate(()=>PADS[0].buttons[9].pressed=true)
 await p.waitForFunction(expected=>bari.paused===expected,pause,{timeout:2000})
 await p.evaluate(()=>PADS[0].buttons[9].pressed=false)
 await p.waitForTimeout(160)
}
console.log('Start pauses and resumes')
const m=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}),k=await m.newPage();k.on('pageerror',e=>err.push(e.message));await k.goto('file://'+__dirname+'/BARI-game.html');await k.waitForTimeout(2200);await k.screenshot({path:'/tmp/g_port0.jpg',type:'jpeg',quality:85});await k.tap('#solo');await k.waitForTimeout(5200);await k.screenshot({path:'/tmp/g_port.jpg',type:'jpeg',quality:85});assert.deepEqual(err,[]);await b.close()})().catch(e=>{console.log('FAILED',e.message);process.exit(1)})
