// node shots.cjs <outdir> source:35.24 ring:32.2 orbit:35.2:az:el:dist ... or ui / mobile
const {chromium}=require('./node_modules/playwright-core'),path=require('path');(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu']}),p=await b.newPage({viewport:{width:1280,height:900},offline:true});
p.on('pageerror',e=>console.log('PAGE ERROR',e.stack.slice(0,600)));p.on('console',m=>/error|warn/.test(m.type())&&console.log(m.text().slice(0,900)))
await p.goto('file://'+path.resolve(__dirname,'BARI-footage-replay.html'));await p.waitForTimeout(1500);const [out,...a]=process.argv.slice(2)
for(const s of a){const [m,t=32,az,el,d]=s.split(':'),n=path.join(out,s.replace(/[:.]/g,'_')+'.jpg')
 if(m==='mobile')await p.setViewportSize({width:390,height:844})
 await p.evaluate(([m,t,az,el,d])=>{const r=window.replay;r.go(+t);if(m==='orbit')r.orbit(+az,+el,+(d||2));else if(m==='marks'){document.getElementById('marks').click()}else r.setMode(m==='ring'?'ring':'source')},[m,t,az,el,d]);await p.waitForTimeout(250)
 if(['mobile','ui','marks'].includes(m))await p.screenshot({path:n,quality:92,type:'jpeg'});else await p.locator('#gl').screenshot({path:n,quality:92,type:'jpeg'})}
await b.close()})()
