const fs=require('fs'),{chromium}=require('playwright-core')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
try{
 const p=await browser.newPage({viewport:{width:1440,height:810},offline:true})
 p.on('pageerror',e=>console.log('error',e));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))})
 await p.goto('file://'+require('path').resolve('../BARI.html'))
 await p.addStyleTag({content:'#webgl{position:fixed;inset:0;width:1440px!important;height:810px!important;z-index:100}'})
 await p.waitForTimeout(450)
 console.log(await p.evaluate(()=>{let c=document.querySelector('#webgl'),g=c.getContext('webgl2');return [c.width,c.height,g?.getParameter(g?.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL)]}))
 fs.mkdirSync('replay',{recursive:true})
 for(let n=0;n<192;n++){
  let data=await p.evaluate(k=>{const e=document.querySelector('#scrub');e.value=k;e.dispatchEvent(new Event('input'));return document.querySelector('#webgl').toDataURL('image/jpeg',.965).split(',')[1]},n*4)
  fs.writeFileSync('replay/'+('000'+n).slice(-3)+'.jpg',Buffer.from(data,'base64'))
  if(n%24===0)console.log(n,data.length)
 }
}finally{await browser.close()}
})()
