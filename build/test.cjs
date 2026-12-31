const {chromium}=require('playwright-core')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1350,height:920},offline:true})
page.on('pageerror',e=>console.log('error',e));page.on('console',m=>console.log(m.text().slice(0,120)))
await page.goto('file://'+require('path').resolve('../BARI.html'))
const shot=async name=>{await page.waitForTimeout(380);await page.screenshot({path:'/tmp/ba-'+name+'.jpg',quality:86});console.log(name,await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight]))}
await page.click('nav button:first-child');await shot('art');await page.keyboard.press('ArrowRight');console.log('HUD',await page.isVisible('#hud'));await page.click('#overlay')
await page.click('nav button:nth-child(2)');await shot('rig')
await page.locator('#scrub').evaluate(el=>{el.value=316;el.dispatchEvent(new Event('input'))});await page.click('#bounds');await shot('contact');await page.click('#bounds')
await page.locator('#speed').evaluate(el=>{el.value=3.15;el.dispatchEvent(new Event('input'))});await shot('high')
await page.click('#reset');await shot('reset');await page.click('#toggle');await page.waitForTimeout(620);console.log(await page.innerText('#timer'));await page.click('#toggle')
await page.click('nav button:nth-child(3)');console.log('sources',await page.locator('article a').count());await shot('notes')
await page.setViewportSize({width:390,height:844});await page.click('nav button:first-child');await shot('phone');await page.click('nav button:nth-child(2)');await shot('smallrig')
await page.click('#hit');await page.click('#wide');await page.click('#wide')
await page.click('nav button:nth-child(4)');await page.click('#still80')
console.log('Cycles width',await page.locator('#render').evaluate(el=>el.naturalWidth))
}finally{await browser.close()}
})()
