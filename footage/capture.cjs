// Render the measured camera with the original 656:480 framing at 2x resolution.
const {chromium}=require('playwright-core')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 let encoder
 try{
  const page=await browser.newPage({viewport:{width:1312,height:960},offline:true})
  await page.goto(pathToFileURL(path.join(__dirname,'BARI-footage-replay.html')).href)
  await page.addStyleTag({content:'footer,header{display:none}'})
  await page.waitForFunction(()=>document.querySelector('#gl').height===960)
  await page.waitForTimeout(800)
  encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','25','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart','-an',path.join(__dirname,'BARI-footage-replay.mp4')],{stdio:['pipe','inherit','inherit']})
  const exit=once(encoder,'close')
  for(let k=0;k<161;k++){
   const data=await page.evaluate(k=>{
    window.replay.go(30+k/25)
    window.replay.render()
    return document.querySelector('#gl').toDataURL('image/jpeg',.97).split(',')[1]
   },k)
   if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain')
  }
  encoder.stdin.end()
  if((await exit)[0]!==0)throw Error('Encoder failed')
 }finally{
  if(encoder&&encoder.exitCode===null)encoder.kill()
  await browser.close()
 }
}
main().catch(err=>{console.error(err);process.exitCode=1})
