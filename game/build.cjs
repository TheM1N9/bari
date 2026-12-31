const fs=require('fs');process.chdir(__dirname);const nm='node_modules/',b64=(t,f)=>`data:${t};base64,`+fs.readFileSync(f).toString('base64')
const js=require('./node_modules/esbuild').buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',preserveSymlinks:true}).outputFiles[0].text.replace(/<\/script/g,'<\\/script')
const F=[['@fontsource-variable/manrope','manrope-latin-wght-normal'],['@fontsource/barlow-condensed','barlow-condensed-latin-700-normal'],['@fontsource/barlow-condensed','barlow-condensed-latin-900-italic'],['@fontsource/barlow-condensed','barlow-condensed-latin-600-normal']]
let h=fs.readFileSync('src/view.html','utf8');F.forEach(([p,f],i)=>h=h.replace('@font'+(i+1),()=>b64('font/woff2',nm+p+'/files/'+f+'.woff2')))
// Keep standalone copies in sync with the recording credits in the audio source directory.
const table=fs.readFileSync('sfx/README.md','utf8').split('## Recording credits')[1].split('## Rebuild')[0]
const rows=table.split(/\r?\n/).filter(line=>line.startsWith('| ['))
const link=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replace(/\[([^\]]+)\]\((https:\/\/(?:commons\.wikimedia\.org|creativecommons\.org)\/[^\s")]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
const recordings=rows.map(row=>{
  const [,title,author,license]=row.split('|').map(s=>s.trim())
  if(!author||!license||!link(title).startsWith('<a ')||license.includes('[')&&!link(license).startsWith('<a '))throw Error('Check recording credit '+row)
  return '<li><div>'+link(title)+'</div><span>'+link(author)+' · '+link(license)+'</span></li>'
}).join('\n')
if(!recordings.includes('Gravity Sound')||!recordings.includes('https://creativecommons.org/licenses/by/4.0/'))throw Error('Missing audio attribution')
h=h.replace('@recordings',()=>recordings)
const art=JSON.stringify({crowd:b64('image/jpeg','art/loop.jpg'),soil:b64('image/jpeg','art/soil.jpg')}),MF=JSON.parse(fs.readFileSync('sfx/manifest.json','utf8')),snd=JSON.stringify(Object.fromEntries(Object.entries(MF).map(([k,m])=>[k,{g:m.gain,...(m.loop?{a:m.loopStart,b:m.loopEnd}:{}),d:m.files.map(f=>b64('audio/mp4','sfx/out/'+f))}]))),lic=[...new Set(F.map(f=>f[0])),'three'].map(p=>fs.readFileSync(nm+p+'/LICENSE','utf8')).join('\n').replace(/--+>/g,'')
const face=JSON.stringify(Object.fromEntries((fs.existsSync('art/roosters')?fs.readdirSync('art/roosters'):[]).filter(f=>f.endsWith('.jpg')).map(f=>[f.slice(0,-4),b64('image/jpeg','art/roosters/'+f)])))
const lg=require('./node_modules/esbuild').transformSync(fs.readFileSync('src/logo.js','utf8'),{format:'cjs'}).code,LG={exports:{}};new Function('module','exports',lg)(LG,LG.exports)
for(const[k,v]of[['@logo',LG.exports.svg],['@face',face],['@art',art],['@snd',snd],['@bundle',js],['@licenses',lic]])h=h.replace(k,()=>v);fs.writeFileSync('BARI-game.html',h);console.log('BARI-game.html',(h.length/1e6).toFixed(1)+' MB')
