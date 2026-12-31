import * as T from 'three'
import {bird,rnd} from './bird.js'
import {sample,aim,LENS,V,clamp,pale,red,rad} from './solve.js'
import {T0,T1,EVENTS,SOURCE,FPS} from './track.js'
const $=id=>document.getElementById(id),{sin,cos,PI,min,max,exp}=Math
const scene=new T.Scene(),cam=new T.PerspectiveCamera(LENS.fov,1.5,.05,40),canvas=$('gl')
const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
R.setPixelRatio(min(2,devicePixelRatio));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02
let t=T0,playing=false,rate=1,mode='source',marks=false,last=0,az=0,el=.12,dist=2.1,dirty=true
const draw=()=>{dirty=true}
// Low morning sun behind the shamiana, soft sky opposite.
{const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(10,48,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(1.05,.86,.64),vec3(.56,.72,.98),smoothstep(-.02,.75,n.y));c=mix(c,vec3(.30,.185,.11),smoothstep(.02,-.12,n.y));float s=max(0.,dot(n,normalize(vec3(-.72,.42,-.56))));c+=vec3(1.,.66,.34)*(pow(s,7.)*1.5+pow(s,90.)*14.);gl_FragColor=vec4(c,1.);}`})))
 const p=new T.PMREMGenerator(R);scene.environment=p.fromScene(s,.03).texture;scene.environmentIntensity=.62}
const sun=new T.DirectionalLight(0xffd09a,5.2);sun.position.set(-3.3,2.7,-2.5);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-1.7,right:1.7,top:1.7,bottom:-1.7,near:.5,far:9});sun.shadow.bias=-.0002;sun.shadow.normalBias=.0022;sun.shadow.radius=3.5;scene.add(sun,sun.target)
const fill=new T.DirectionalLight(0xfff0dc,1.7);fill.position.set(1.6,1.9,4);scene.add(fill)
const tex=(k,srgb=true)=>{const m=new T.TextureLoader().load(window.ART[k],draw);if(srgb)m.colorSpace=T.SRGBColorSpace;m.anisotropy=16;return m}
{ // Crowd plate on a drum about six metres from the lens, thrown slightly out of focus.
 const m=tex('crowd');m.wrapS=T.MirroredRepeatWrapping;m.repeat.x=-3.06;m.offset.x=4.012
 const mat=new T.MeshBasicMaterial({map:m,side:T.BackSide,toneMapped:false})
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec4 k=vec4(0.);for(int i=0;i<16;i++){float a=float(i)*2.399,r=sqrt((float(i)+.5)/16.);k+=texture2D(map,vMapUv+vec2(cos(a)*.0021,sin(a)*.0058)*r,.4)/16.;}diffuseColor.rgb*=k.rgb*vec3(.97,.93,.88);`)}
 const w=new T.Mesh(new T.CylinderGeometry(4.15,4.15,3.77,160,1,true),mat);w.position.y=1.525;w.rotation.y=.04;scene.add(w)
 const a=tex('soil');a.wrapS=a.wrapT=T.MirroredRepeatWrapping;a.repeat.set(6,6)
 const g=new T.MeshStandardMaterial({map:a,bumpMap:a,bumpScale:1.6,roughness:1,envMapIntensity:.55})
 g.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
  vec3 s1=texture2D(map,vMapUv).rgb,s2=texture2D(map,vMapUv.yx*.37+.21).rgb,s3=texture2D(map,vMapUv*.11+.4).rgb;
  float l2=dot(s2,vec3(.33)),l3=dot(s3,vec3(.33));
  vec3 c=s1*(.62+.95*l2)*(.70+.75*l3);vec2 q=(vMapUv-3.)*2.;float d=length(q);
  float w=abs(d-2.02+.05*(l3-.4)),li=(1.-smoothstep(.012,.042,w))*smoothstep(.16,.46,dot(s1,vec3(.4))+.10*l2);
  c=mix(c,vec3(.80,.75,.66),li*.75);c=mix(c,vec3(.46,.31,.20)*(.75+.5*l2),smoothstep(2.6,4.1,d)*.55);
  c=mix(vec3(dot(c,vec3(.3,.58,.12))),c,.70);diffuseColor.rgb*=c*vec3(.66,.595,.52);`)}
 const f=new T.Mesh(new T.PlaneGeometry(12,12),g);f.rotation.x=-PI/2;f.receiveShadow=true;scene.add(f)
 for(const j of [0,1]){const n=j?900:520,o=new T.Object3D(),im=new T.InstancedMesh(j?new T.DodecahedronGeometry(1,0):new T.CylinderGeometry(.5,.5,1,5),new T.MeshStandardMaterial({roughness:.95}),n)
  for(let i=0;i<n;i++){const r=.3+3.6*Math.sqrt(rnd()),a=rnd()*2*PI,s=rnd()**3;o.position.set(r*cos(a),.001,r*sin(a));o.rotation.set(j?rnd()*6:PI/2,rnd()*6,j?rnd()*6:rnd()*6,'YXZ')
   j?o.scale.set(.0016+s*.008,.0012+s*.005,.0015+s*.007):o.scale.set(.0022,.025+.07*rnd(),.0016);if(!j)o.position.y=.0025;o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,new T.Color(j?0x7a5a42:0xd9b878).multiplyScalar(.55+.6*rnd()))}
  im.castShadow=im.receiveShadow=true;scene.add(im)}
}
const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.4,'#ffffff88');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})()
const contact=Array.from({length:6},()=>{const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:blob,color:0x120702,transparent:true,depthWrite:false}));o.rotation.x=-PI/2;scene.add(o);return o})
const birds=[bird(scene,0),bird(scene,1)],state=()=>[sample(0,t),sample(1,t)]
const mid=V(0,.27,0)
function pose(){
 const s=state();birds.forEach((b,i)=>{b.pose(s[i],s[1-i].head)
  const o=contact[i*3];o.position.set(s[i].p.x,.0015,s[i].p.z);o.scale.set(.62,.42,1);o.rotation.z=s[i].yaw;o.material.opacity=.62*exp(-3.2*max(0,s[i].p.y-.2))
  s[i].feet.forEach((f,j)=>{const c=contact[i*3+1+j];c.position.set(f.p.x+.01*cos(s[i].yaw),.002,f.p.z);c.scale.set(.17,.13,1);c.material.opacity=.7*exp(-26*max(0,f.p.y-.012))})})
 const m=s[0].p.clone().add(s[1].p).multiplyScalar(.5);m.y=.27;return[s,m]
}
function view(m){
 const a=canvas.clientWidth/canvas.clientHeight;cam.aspect=a
 if(mode==='source'){cam.fov=a>=LENS.aspect?LENS.fov:2*Math.atan(Math.tan(LENS.fov/2*rad)*LENS.aspect/a)/rad;aim(cam,t)}
 else{const f=mode==='ring'?30:32,w=max(1,1.45/a),d=dist*w,A=mode==='ring'?-.03:az,E=mode==='ring'?.015:el;cam.fov=f
  cam.position.set(m.x+d*sin(A)*cos(E),max(.06,m.y+.02+d*sin(E)),m.z+d*cos(A)*cos(E));cam.rotation.order='YXZ';cam.lookAt(m.x,m.y+.02,m.z)}
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
const smoothMid=V()
{let n=0;for(let k=0;k<=644;k+=20){const a=sample(0,T0+k/100).p,b=sample(1,T0+k/100).p;smoothMid.add(a).add(b);n+=2}smoothMid.divideScalar(n);smoothMid.y=.27}
// Measured points drawn over the model, only in the source camera.
const O=$('ov'),ox=O.getContext('2d')
function overlay(){
 const w=O.width=canvas.clientWidth*2,h=O.height=canvas.clientHeight*2;O.hidden=!(marks&&mode==='source');if(O.hidden)return
 const s=min(w/LENS.aspect,h),fw=s*LENS.aspect,x0=(w-fw)/2,y0=(h-s)/2;ox.strokeStyle='#fff7';ox.lineWidth=2;ox.strokeRect(x0,y0,fw,s)
 ;[[pale,'#ffe08a'],[red,'#ff8d78']].forEach(([b,c])=>{
  const k=b.keys.reduce((a,k)=>Math.abs(k[0]-t)<Math.abs(a[0]-t)?k:a);ox.strokeStyle=ox.fillStyle=c;ox.lineWidth=3;ox.globalAlpha=Math.abs(k[0]-t)<.021?1:.35
  const P=q=>[x0+q[0]*fw,y0+q[1]*s],line=(a,b)=>{ox.beginPath();ox.moveTo(...P(a));ox.lineTo(...P(b));ox.stroke()}
  line(k[1],k[2]);for(const q of [k[3],k[4]])if(q){ox.setLineDash(q[2]==='i'?[8,8]:[]);line(k[1],q);ox.setLineDash([])}
  for(const q of [k[1],k[2],k[3],k[4]])if(q){const p=P(q);ox.beginPath();ox.arc(p[0],p[1],8,0,7);q[2]==='i'?ox.stroke():ox.fill()}
 });ox.globalAlpha=1
}
function render(){
 const [,m]=pose();mid.copy(smoothMid);if(mode!=='source')mid.lerp(m,.35)
 view(mid);R.render(scene,cam);overlay()
 $('scrub').value=t;$('time').textContent=t.toFixed(2);$('phase').textContent=EVENTS.filter(e=>e[0]<=t+.001).at(-1)[1];$('src').href=SOURCE.at(t)
}
function loop(now){
 const dt=min(.05,(now-last)/1000);last=now
 if(playing){t+=dt*rate;if(t>=T1){t=T1;playing=false;label()}dirty=true}
 if(dirty){dirty=false;render()}
 requestAnimationFrame(loop)
}
const label=()=>{$('play').textContent=playing?'Pause':t>=T1?'Replay':'Play'}
const go=x=>{t=clamp(x,T0,T1);playing=false;label();draw()}
$('play').onclick=()=>{if(t>=T1)t=T0;playing=!playing;label()}
$('scrub').min=T0;$('scrub').max=T1;$('scrub').oninput=e=>go(+e.target.value)
$('marks').onclick=()=>{marks=!marks;$('marks').setAttribute('aria-pressed',marks);if(marks&&mode!=='source')setMode('source');draw()}
const setMode=m=>{mode=m;document.querySelectorAll('[data-cam]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cam===m));draw()}
document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>setMode(b.dataset.cam))
document.querySelectorAll('[data-rate]').forEach(b=>b.onclick=()=>{rate=+b.dataset.rate;document.querySelectorAll('[data-rate]').forEach(q=>q.setAttribute('aria-pressed',q===b))})
EVENTS.forEach(([a,n])=>{const b=document.createElement('button');b.style.left=(a-T0)/(T1-T0)*100+'%';b.title=n+' · '+a.toFixed(2)+' s';b.setAttribute('aria-label',b.title);b.onclick=()=>go(a);$('ticks').append(b)})
$('about').onclick=()=>$('notes').showModal();$('close').onclick=()=>$('notes').close()
addEventListener('keydown',e=>{if($('notes').open||e.target.matches('input')&&e.code!=='Space')return;if(e.code==='Space'){e.preventDefault();$('play').click()}if(e.code==='ArrowRight')go(t+1/FPS);if(e.code==='ArrowLeft')go(t-1/FPS)})
let drag;canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,mode==='orbit'?az:mode==='ring'?-.03:0,mode==='orbit'?el:mode==='ring'?.015:.28];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(mode!=='orbit'&&Math.hypot(dx,dy)<4)return;if(mode!=='orbit')setMode('orbit');az=drag[2]-dx*.007;el=clamp(drag[3]+dy*.006,-.08,1.35);draw()}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
canvas.addEventListener('wheel',e=>{if(mode==='source')return;e.preventDefault();dist=clamp(dist*exp(e.deltaY*.001),.7,3.6);draw()},{passive:false})
new ResizeObserver(()=>{R.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()}).observe(canvas)
window.replay={go,setMode,birds,state,cam,render,orbit:(a,e,d)=>{az=a;el=e;dist=d;setMode('orbit')},get t(){return t},get playing(){return playing}}
label();requestAnimationFrame(loop)
