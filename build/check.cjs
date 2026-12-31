const {chromium}=require('playwright-core')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1450,height:890},offline:true})
page.on('pageerror',e=>console.log('error',e));page.on('console',m=>console.log(m.text().slice(0,800)))
await page.goto('file://'+require('path').resolve('../BARI.html'))
await page.waitForTimeout(480)
for(let k of process.argv.slice(2)){
 if(+k>=0)await page.locator('#scrub').evaluate((el,i)=>{el.value=i;el.dispatchEvent(new Event('input'))},+k)
 else if(k==='mobile')await page.setViewportSize({width:390,height:844})
 else if(k!=='all')await page.click('#'+k)
 await page.waitForTimeout(100)
 let file={path:'/tmp/bar-'+k+'.jpg',quality:95}
 if(k==='all'||k==='mobile')await page.screenshot(file)
 else await page.locator('#webgl').screenshot(file)
 console.log(k)
}
}finally{await browser.close()}
})()
