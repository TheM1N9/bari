const fs=require('fs');process.chdir(__dirname);const nm='node_modules/',b64=(t,f)=>`data:${t};base64,`+fs.readFileSync(f).toString('base64')
const js=require('./node_modules/esbuild').buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',preserveSymlinks:true}).outputFiles[0].text.replace(/<\/script/g,'<\\/script')
const F=[['@fontsource-variable/manrope','manrope-latin-wght-normal'],['@fontsource/barlow-condensed','barlow-condensed-latin-700-normal'],['@fontsource/noto-sans-telugu','noto-sans-telugu-telugu-700-normal']]
const art=JSON.stringify({crowd:b64('image/jpeg','art/crowd.jpg'),soil:b64('image/jpeg','art/soil.jpg')}),lic=[...F.map(f=>f[0]),'three'].map(p=>fs.readFileSync(nm+p+'/LICENSE','utf8')).join('\n').replace(/--+>/g,'')
for(const[src,out]of[['src/render.html','/tmp/bari-bout-render.html'],['src/view.html','BARI-fight.html']]){if(!fs.existsSync(src))continue;let h=fs.readFileSync(src,'utf8');F.forEach(([p,f],i)=>h=h.replace('@font'+(i+1),()=>b64('font/woff2',nm+p+'/files/'+f+'.woff2')))
 for(const[k,v]of[['@art',art],['@audio',fs.existsSync('audio/fight.m4a')?b64('audio/mp4','audio/fight.m4a'):''],['@bundle',js],['@licenses',lic]])h=h.replace(k,()=>v);fs.writeFileSync(out,h);console.log(out,(h.length/1e6).toFixed(1)+' MB')}
// Pack the comparison gallery for offline release downloads.
if(fs.existsSync('frames.html')){
 const gallery=fs.readFileSync('frames.html','utf8').replace(/src="(stills\/f[\d_]+\.jpg)"/g,(_,path)=>'src="'+b64('image/jpeg',path)+'"')
 fs.writeFileSync('BARI-frames.html',gallery)
}
