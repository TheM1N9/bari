import * as T from 'three'
import {bird,V,plumageMap,group,rand,add} from './plumage.js'
import {trial,rate,smooth,clamp,colliders,foot} from './model.js'
const el=id=>document.getElementById(id),scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.04,35)
let renderer,birds,frames,idx=0,running=false,az=.04,elv=-.046,zoom=1,prev=0,debug=false
const {sin,cos,PI:pi,abs,max,min,exp}=Math
let shade=[],dust=[],contacts=[],raf=0
function arena(){
 scene.background=new T.Color(0xffedcc)
 scene.add(new T.HemisphereLight(0xe9f1ff,0xffd4b9,1.05))
 const key=add(scene,new T.DirectionalLight(0xffdda6,4.8),-4,2.7,-4)
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-1.65,right:1.65,top:1.6,bottom:-1.6,near:.1,far:10})
 key.shadow.normalBias=.0013;key.shadow.bias=-.00019;key.shadow.radius=3
 add(scene,new T.DirectionalLight(0xdce7ff,1.55),2,2,3)
 add(scene,new T.DirectionalLight(0xffd49e,2.85),-1,1,-3)
 const texture=(key,rx,ry)=>{
  const m=new T.TextureLoader().load(art[key],()=>draw());m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.MirroredRepeatWrapping;m.repeat.set(rx,ry);m.anisotropy=8;return m
 }
 const pano=texture('crowd',4,1);pano.offset.x=4.012;pano.repeat.x=-3.06;plumageMap(texture("ref",1,1))
 const backdrop=new T.MeshBasicMaterial({map:pano,side:T.BackSide})
 backdrop.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
  vec2 dv=vec2(.00125,.00375);
  vec4 texel=texture2D(map,vMapUv,1.06)*.24;
  for(int i=0;i<8;i++){
   float a=float(i)*.7854;
   texel+=texture2D(map,vMapUv+dv*vec2(cos(a),sin(a)),1.24)*.095;
  }
  diffuseColor*=vec4(texel.rgb*.91+vec3(.017,.013,.011),1.);
 `)}
 const wall=add(scene,new T.Mesh(new T.CylinderGeometry(4.15,4.15,3.77,160,1,true),backdrop),0,1.539,0)
 wall.rotation.y=.04
 const soil=texture('soil',7,7)
 const floor=new T.MeshStandardMaterial({map:soil,color:0xa19ea6,bumpMap:soil,bumpScale:.013,roughness:1})
 floor.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  float dist=length(vMapUv-vec2(3.5))*1.714;
  vec3 c=texture2D(map,vMapUv*.35+.15).rgb;
  diffuseColor.rgb*=.51+2.2*c;
  float line=1.-smoothstep(.007,.022,abs(dist-1.47+.034*(c.r-.47)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.67,.54),line*smoothstep(.19,.66,c.r));
  diffuseColor.rgb*=1.-.45*smoothstep(1.25,5.,dist);
  diffuseColor.rgb*=.64+.8*smoothstep(.28,.51,texture2D(map,vMapUv*.19).r);
  float clouds=texture2D(map,vMapUv*.26+vec2(.07,.2)).r;
  diffuseColor.rgb*=.48+.65*smoothstep(.26,.5,clouds);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.28,.6,.12))),.24);
 `)}
 const base=add(scene,new T.Mesh(new T.PlaneGeometry(12,12),floor));base.rotation.x=-pi/2;base.receiveShadow=true
 // Broken rice straw and small stones catch the low sun.
 for(let j=0;j<2;j++){
  const obj=new T.Object3D(),n=j?1750:1300
  const flakes=add(scene,new T.InstancedMesh(j?new T.DodecahedronGeometry(1):new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.96}),n))
  for(let i=0;i<n;i++){
    let r=rand()**2
    obj.position.set((rand()-.5)*5,.0005,(rand()-.5)*5)
    obj.rotation.set(rand()*.14,rand()*pi,rand()*.18)
    if(j)obj.scale.setScalar(.0018+r*.007).multiply(V(1,.47,.7))
    else obj.scale.set(.006+.046*r,.0014,.001+r*.002)
    obj.updateMatrix();flakes.setMatrixAt(i,obj.matrix)
    flakes.setColorAt(i,new T.Color(j?0x886148:0xe1b576).multiplyScalar(.23+.84*rand()))
  }
  flakes.castShadow=true;flakes.receiveShadow=true
 }
 const cv=document.createElement('canvas');cv.width=cv.height=96
 let ctx=cv.getContext('2d'),g=ctx.createRadialGradient(48,48,1,48,48,48)
 g.addColorStop(0,'#fff');g.addColorStop(.43,'#ffffff80');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
 let blob=new T.CanvasTexture(cv)
 for(let i=0;i<6;i++){
  let o=add(scene,new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:blob,color:0x210e01,transparent:true,depthWrite:false})))
  o.rotation.x=-pi/2;shade.push(o)
 }
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
  let o=add(scene,new T.LineSegments(new T.WireframeGeometry(j?new T.CapsuleGeometry(.067,.16,3,10):new T.IcosahedronGeometry(.14,1)),new T.LineBasicMaterial({color:i?0x8deaff:0xffdf8c,transparent:true,opacity:.58})))
  contacts.push(o)
 }
 for(let i=0;i<4;i++){
  let o=add(scene,new T.Points(new T.BufferGeometry(),new T.PointsMaterial({size:.015,map:blob,color:0xffd299,transparent:true,depthWrite:false})))
  let a=new T.BufferAttribute(new Float32Array(3*105),3);o.geometry.setAttribute('position',a);o.frustumCulled=false
  dust.push({o,a,particles:Array.from({length:105},()=>[rand()-.5,rand()-.5,rand(),rand()])})
 }
}
function setup(){
 renderer=new T.WebGLRenderer({canvas:el('webgl'),antialias:true,powerPreference:'high-performance'})
 renderer.setPixelRatio(min(1.65,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 arena()
 birds=[bird(scene,0),bird(scene,1)]
 el('hit').onclick=()=>{idx=frames.at(-1).contact;stop();draw()}
 el('bounds').onclick=()=>{debug=!debug;el('bounds').setAttribute('aria-pressed',debug);draw()}
 el('closeup').onclick=()=>{zoom=zoom===1?.78:1;el('closeup').setAttribute('aria-pressed',zoom<1);draw()}
 el('wide').onclick=()=>{el('motion').classList.toggle('cinema');el('wide').textContent=el('motion').classList.contains('cinema')?'Exit':'Expand'}
 document.addEventListener('keydown',e=>{
  if(el('motion').hidden)return
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();el('toggle').click()}
  if(e.code==='Escape'&&el('motion').classList.contains('cinema'))el('wide').click()
 })
 let canvas=el('webgl'),drag
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,az,elv];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag){az=drag[2]-(e.clientX-drag[0])*.009;elv=Math.max(-.046,Math.min(1.44,drag[3]+(e.clientY-drag[1])*.007));draw()}}
 canvas.onlostpointercapture=()=>drag=null
 new ResizeObserver(()=>{if(canvas.clientWidth){camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix();renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()}}).observe(canvas)
 el('side').onclick=()=>{az=0;elv=-.046;draw()}
 el('top').onclick=()=>{az=.80;elv=.69;draw()}
 el('scrub').oninput=e=>{idx=+e.target.value;stop();draw()}
 el('toggle').onclick=()=>{if(running)return stop();if(idx>=frames.length-1)idx=0;running=true;prev=performance.now();el('toggle').textContent='Pause';raf=requestAnimationFrame(tick)}
 el('reset').onclick=()=>{stop();idx=0;el('toggle').textContent='Play';draw()}
 for(let name of ['speed','grip','lag'])el(name).oninput=()=>{stop();simulate();draw()}
 simulate();idx=158
}
function simulate(){
 const values=['speed','grip','lag'].map(name=>{let e=el(name);e.nextElementSibling.textContent=e.value;return +e.value})
 frames=trial(values[0],values[1],values[2]/1000)
}
function draw(){
 if(!frames||!renderer||!el('webgl').clientWidth)return
 const k=Math.round(idx),t=k/rate,f=frames[k],[a,b]=f.birds
 const land=(frames.at(-1).birds[0].land+frames.at(-1).birds[1].land)/480,up=smooth(1.025,1.425,t)*(1-smooth(land-.22,land+.239,t)),h=.293+(.33+(+el('speed').value-2.7)*.22)*up
 const distance=zoom*max(1.99+.9*up+1.38*max(0,sin(elv)), (b.x-a.x+1.016+.18*abs(sin(2*az)))/(.477*camera.aspect),2.84/camera.aspect)
 const d=min(distance,3.82)
 camera.fov=2*Math.atan(.240*distance/d)*180/pi;camera.updateProjectionMatrix()
 camera.position.set(d*sin(az)*cos(elv),h+d*sin(elv),d*cos(az)*cos(elv));camera.lookAt(0,h,0)
 birds.forEach((pose,i)=>{
  const m=f.birds[i];pose(m,t,b.x-a.x)
  colliders(m).forEach(([x,y,z],j)=>{let proxy=contacts[i*2+j];proxy.visible=debug;proxy.position.set(x,y,z)})
  const shadow=shade[i*3]
  shadow.position.set(m.x,.0008,m.z);shadow.scale.set(.65,.39,1);shadow.material.opacity=.64*exp(-6*max(0,m.y-.30))
  for(let j=0;j<2;j++){
   const toe=foot(m,j?1:-1,t),o=shade[i*3+j+1]
   o.position.set(toe.x+.018*m.s,.001,toe.z);o.scale.set(.20,.106,1);o.material.opacity=.83*exp(-32*(toe.y-.009))
   const {o:p,a,particles}=dust[i*2+j],event=j?frames.at(-1).birds[i].land:m.launch,dt=(k-event)/rate
   p.visible=dt>=0&&dt<.49
   if(p.visible){
    const start=frames[event].birds[i]
    p.material.opacity=.93*(1-dt/.49)
    particles.forEach(([x,z,y,s],n)=>a.setXYZ(n,start.x+x*(.18+dt*.83)-start.s*dt*(j?.12:.55),max(-.025,dt*((.46+y*1.78)-dt*4.905)+.015*s),start.z+z*(.19+dt*.67)))
    a.needsUpdate=true
   }
  }
 })
 el('scrub').value=k;el('timer').textContent=t.toFixed(2)+' s'
 el('impulse').textContent=f.impulse.toFixed(2)+' N·s'
 el('height').textContent=f.birds.map(b=>Math.round(b.y*100)).join(' / ')+' cm'
 el('phase').textContent=f.contact&&k-f.contact<8?'Contact':t>2.7?'Ready':f.birds.some(b=>b.land&&k-b.land>36)?'Recovery':f.birds.some(b=>b.land)?'Landing':f.contact?'Separation':a.age>0?'Takeoff':a.age>-.26?'Load':'Approach'
 renderer.render(scene,camera)
}
function tick(now){if(!running)return;idx=min(frames.length-1,idx+(now-prev)*rate/1000*Number(el('pace').value));prev=now;draw();if(idx>=frames.length-1)stop();else raf=requestAnimationFrame(tick)}
function stop(){cancelAnimationFrame(raf);running=false;el('toggle').textContent=idx>=frames.length-1?'Replay':'Play'}
window.lab=active=>{if(!active)return stop();if(!renderer)setup();draw()}
