const fs=require('fs'),path=require('path');process.chdir(__dirname)
const nm='node_modules/',b64=(t,f)=>`data:${t};base64,`+fs.readFileSync(f).toString('base64')
const js=require('./node_modules/esbuild').buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,preserveSymlinks:true}).outputFiles[0].text.replace(/<\/script/g,'<\\/script')
const F=[['@fontsource-variable/manrope','manrope-latin-wght-normal'],['@fontsource/barlow-condensed','barlow-condensed-latin-700-normal']]
let h=fs.readFileSync('src/view.html','utf8');F.forEach(([p,f],i)=>h=h.replace('@font'+(i+1),b64('font/woff2',nm+p+'/files/'+f+'.woff2')))
const art=JSON.stringify(Object.fromEntries(['crowd','soil'].map(k=>[k,b64('image/jpeg','art/'+k+'.jpg')])))
const lic=[...F.map(f=>f[0]),'three'].map(p=>fs.readFileSync(nm+p+'/LICENSE','utf8')).join('\n').replace(/--+>/g,'')
for(const [k,v] of [['@art',art],['@bundle',js],['@licenses',lic]])h=h.replace(k,()=>v)
fs.writeFileSync('BARI-footage-replay.html',h);console.log((h.length/1e6).toFixed(1)+' MB')
