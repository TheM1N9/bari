// Ring, light, dust and the image pipeline: reflection, occlusion, light shafts, depth of field, motion blur, bloom, grade.
import * as T from 'three'
import {bird,rnd} from './bird.js'
import {V,clamp} from './solve.js'
import {SUN,SHADOW,L,NOISE as GN,FROND,lit} from './light.js'
import {BOUT} from './rules.js'
import {ROOSTERS} from './roosters.js'
import {LETTERS,GAP,WIDTH} from './logo.js'
const RING=BOUT.ring
const {sin,cos,PI,min,max,exp,sqrt,tan}=Math
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,16/9,.03,40)
let R,birds=[],kinds=[],U={t:{value:0},f:{value:0},x:{value:0},dim:{value:0},mood:{value:0}},contact,sun,fill,rimL
// Every effect can be switched off, for slower machines and for checking what each one does.
export const FX={rough:1,ao:1,soft:1,mirror:1,sss:1,shafts:1,blur:1}
// Shallow water left where the ground was sprinkled: x, z, half length, half width, turn.
export const WET=[[-1.15,.95,.46,.24,.5],[1.32,.62,.38,.20,-.7],[.35,-1.45,.50,.22,.2],[-1.62,-.72,.34,.19,1.2],[.95,1.62,.36,.18,-.3],[2.75,-.6,.55,.26,1.3],[-2.6,1.3,.60,.28,-.8],[-.6,2.75,.62,.27,.1],[1.7,-2.4,.55,.25,.7],[-1.9,-2.35,.5,.24,-.5]]
export const wetAt=(x,z)=>{let m=0;for(const[a,b,l,w,r]of WET){const c=cos(r),s=sin(r),p=x-a,q=z-b,u=(p*c+q*s)/l,v=(q*c-p*s)/w;m=max(m,1-sqrt(u*u+v*v))}return m}
const wetGL=`float wet(vec2 p){float m=0.;${WET.map(([a,b,l,w,r])=>`{vec2 q=p-vec2(${a.toFixed(3)},${b.toFixed(3)});q=vec2(q.x*${cos(r).toFixed(4)}+q.y*${sin(r).toFixed(4)},q.y*${cos(r).toFixed(4)}-q.x*${sin(r).toFixed(4)})/vec2(${l.toFixed(3)},${w.toFixed(3)});m=max(m,1.-length(q));}`).join('')}return m;}\n`
const mirror={cam:new T.PerspectiveCamera(),m:{value:new T.Matrix4()},t:{value:null},on:{value:0}}
export function setup(canvas,art,redraw){
 R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;R.autoClear=true
 // Sky light: warm at the horizon, blue above, earth below, brightest towards the sun.
 {const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(10,48,24),new T.ShaderMaterial({side:T.BackSide,uniforms:{sd:{value:SUN}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 sd;varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(1.05,.84,.60),vec3(.52,.69,.98),smoothstep(-.02,.75,n.y));c=mix(c,vec3(.30,.18,.105),smoothstep(.02,-.12,n.y));float s=max(0.,dot(n,sd));c+=vec3(1.,.64,.32)*(pow(s,6.)*1.7+pow(s,90.)*16.);gl_FragColor=vec4(c,1.);}`})))
  const p=new T.PMREMGenerator(R);scene.environment=p.fromScene(s,.03).texture;scene.environmentIntensity=.60}
 sun=new T.DirectionalLight(0xffc98c,6.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-SHADOW.w/2,right:SHADOW.w/2,top:SHADOW.h/2,bottom:-SHADOW.h/2,near:SHADOW.near,far:SHADOW.far});sun.shadow.bias=-.0002;sun.shadow.normalBias=.0022;sun.shadow.radius=3;scene.add(sun,sun.target)
 fill=new T.DirectionalLight(0xffecd4,1.15);fill.position.set(1.6,1.9,4);rimL=new T.DirectionalLight(0xcfe0ff,.7);rimL.position.set(4,2,-1.5);scene.add(fill,rimL)
 const tex=k=>{const m=new T.TextureLoader().load(art[k],redraw);m.colorSpace=T.SRGBColorSpace;m.anisotropy=16;return m}
 // One closed panorama, 26.07 m round and 4.35 m high, feet on the ground and its sun behind ours.
 {const m=tex('crowd');m.wrapS=T.RepeatWrapping;m.repeat.set(-1,1.5);m.offset.x=.125+(Math.atan2(SUN.x,SUN.z)/(2*PI)+1)%1
  const mat=new T.MeshBasicMaterial({map:m,side:T.BackSide})
  mat.onBeforeCompile=s=>{s.uniforms.uf=U.f;s.uniforms.ux=U.x;s.uniforms.ud=U.dim;s.uniforms.um=U.mood;s.fragmentShader=GN+'uniform float uf,ux,ud,um;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 q=vMapUv;float who=floor(q.x*44.),ph=h1(vec2(who,3.))*6.28,body=smoothstep(.12,.26,q.y)*(1.-smoothstep(.44,.52,q.y)),cell=sin(3.14159*fract(q.x*44.));
   q.y-=body*cell*(.0011*sin(uf*(1.1+h1(vec2(who,9.)))+ph)+ux*.0055*max(0.,sin(uf*(7.+3.*h1(vec2(who,5.)))+ph)));q.x+=body*cell*.00035*sin(uf*.8+ph*2.);
   vec4 k=vec4(0.);for(int i=0;i<10;i++){float a=float(i)*2.399,r=sqrt((float(i)+.5)/10.);k+=texture2D(map,vec2(q.x,min(q.y,.985))+vec2(cos(a)*.00052,sin(a)*.0031)*r,.1)/10.;}
   vec3 c=k.rgb;float lu=dot(c,vec3(.3,.59,.11));c=mix(vec3(lu),c,.84);float crowd=1.-smoothstep(.40,.56,q.y);c*=mix(.70,1.12,smoothstep(.15,.85,lu))*mix(1.,.80,crowd);c=mix(c,vec3(.80,.74,.66),smoothstep(.93,1.30,vMapUv.y));diffuseColor.rgb*=c*vec3(1.08,.965,.82)*1.02*mix(vec3(1.),vec3(.20,.15,.17),ud)*mix(vec3(1.),vec3(.080,.038,.025)*(.45+1.7*smoothstep(.62,.10,vMapUv.y)),um);`)}
  const H=4.35*1.5,w=new T.Mesh(new T.CylinderGeometry(4.15,4.15,H,160,1,true),mat);w.position.y=H/2-.435;scene.add(w)}
 {const a=tex('soil');a.wrapS=a.wrapT=T.MirroredRepeatWrapping;a.repeat.set(6,6)
  const g=lit(Object.assign(new T.MeshStandardMaterial({map:a,bumpMap:a,bumpScale:2.2,roughness:1,envMapIntensity:.5}),{onBeforeCompile:s=>{Object.assign(s.uniforms,{ud:U.dim,um:U.mood,mir:mirror.t,mirM:mirror.m,mirOn:mirror.on,uR:{get value(){return FX.rough}}})
   s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader=GN+wetGL+'varying vec3 vW;uniform float ud,um;uniform sampler2D mir;uniform mat4 mirM;uniform float mirOn,uR;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 s1=texture2D(map,vMapUv).rgb,s2=texture2D(map,vMapUv.yx*.37+.21).rgb,s3=texture2D(map,vMapUv*.11+.4).rgb,s4=texture2D(map,vMapUv*3.3+.7).rgb;
   float l2=dot(s2,vec3(.33)),l3=dot(s3,vec3(.33));vec2 q=(vMapUv-3.)*2.;float d=length(q);
   vec3 c=s1*(.62+.95*l2)*(.70+.75*l3)*(.72+.75*dot(s4,vec3(.33)));
   float n=vn(q*3.+5.)*.6+vn(q*9.)*.4,scuff=smoothstep(.42,.78,n)*(1.-smoothstep(1.3,2.1,d));c*=1.-.24*scuff;
   float wn=wet(vW.xz)+(vn(vW.xz*7.)-.5)*.34+(vn(vW.xz*23.)-.5)*.10,damp=smoothstep(-.22,.20,wn),pool=smoothstep(.24,.36,wn);
   float w=abs(d-${RING.toFixed(2)}+.05*(l3-.4)+.018*(vn(q*14.)-.5)),li=(1.-smoothstep(.014,.046,w))*smoothstep(.22,.60,dot(s1,vec3(.4))+.10*l2+.35*vn(q*26.))*(1.-pool);
   c=mix(vec3(dot(c,vec3(.3,.58,.12))),c,.72);c=mix(c,vec3(.86,.80,.70),li*.80);c=mix(c,vec3(.44,.29,.18)*(.75+.5*l2),smoothstep(2.6,4.1,d)*.5);
   c*=mix(vec3(1.),vec3(.52,.47,.44),damp*.85);c*=mix(1.,.62,pool);
   diffuseColor.rgb*=c*vec3(.66,.585,.50)*mix(1.,.45,ud)*mix(1.,.09+.95*exp(-d*d*.42),um);`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(1.,.97-.16*smoothstep(.45,.8,l2+.3*n)-.10*scuff,uR);roughnessFactor=mix(roughnessFactor,.52,damp*uR);roughnessFactor=mix(roughnessFactor,.07,pool*uR);`)
   .replace('#include <normal_fragment_maps>',`vec3 flatN=normal;
   #include <normal_fragment_maps>
   normal=normalize(mix(flatN,normal,(1.-pool)*(1.-.35*damp)));`)
   .replace('#include <opaque_fragment>',`
   // Thin water: the scene seen in a flat mirror, stronger at a low angle, broken up by grit at the edge.
   if(mirOn>.5&&damp>.01){vec4 mp=mirM*vec4(vW,1.);vec2 uv=mp.xy/mp.w+(vec2(vn(vW.xz*31.),vn(vW.xz*31.+9.))-.5)*.004;float rr=mix(.030,.0016,pool);vec3 rf=vec3(0.);float an=6.28*h1(gl_FragCoord.xy*.013);for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.)*rr,a=float(i)*2.4+an;rf+=min(texture2D(mir,uv+vec2(cos(a),sin(a)*1.7)*r).rgb,vec3(4.));}rf/=8.;
    float nv=clamp(dot(normalize(vViewPosition),flatN),0.,1.),fr=.02+.98*pow(1.-nv,5.);outgoingLight=mix(outgoingLight,rf,clamp(fr*1.15,0.,1.)*mix(damp*.16,.96,pool));}
   #include <opaque_fragment>`)}}))
  const f=new T.Mesh(new T.PlaneGeometry(12,12),g);f.rotation.x=-PI/2;f.receiveShadow=true;f.layers.set(2);scene.add(f)
  for(const j of[0,1]){const n=j?1500:760,o=new T.Object3D(),im=new T.InstancedMesh(j?new T.DodecahedronGeometry(1,0):new T.CylinderGeometry(.5,.5,1,5),lit(new T.MeshStandardMaterial({roughness:.92}),{lite:true}),n)
   for(let i=0;i<n;i++){const r=.2+3.7*sqrt(rnd()),a=rnd()*2*PI,s=rnd()**3;o.position.set(r*cos(a),.001,r*sin(a));o.rotation.set(j?rnd()*6:PI/2,rnd()*6,rnd()*6,'YXZ');j?o.scale.set(.0014+s*.008,.0010+s*.005,.0013+s*.007):o.scale.set(.0020,.025+.07*rnd(),.0014);if(!j)o.position.y=.0025;o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,new T.Color(j?0x7a5a42:0xd9b878).multiplyScalar(.5+.6*rnd()))}
   im.castShadow=im.receiveShadow=true;im.frustumCulled=false;im.layers.set(2);scene.add(im)}}
 {const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.4,'#ffffff88');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,128,128);const map=new T.CanvasTexture(c)
  contact=Array.from({length:6},()=>{const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,color:0x0a0401,transparent:true,depthWrite:false}));o.rotation.x=-PI/2;o.layers.set(2);scene.add(o);return o});cam.layers.enable(2)}
 scene.background=new T.Color(.78*1.232,.70*1.086,.60*.918);setBirds('abrasu','dega');dust();feathers();spray();embers();motes();pipeline();return R
}
// Roosters are built once per side and kept, so browsing them is instant the second time.
const flock={}
export function rooster(kind,i,twin=false){return flock[kind+i+twin]??=(()=>{const b=bird(scene,kind,i,twin);b.root.traverse(o=>{if(o.isMesh){o.layers.enable(1);o.userData.pm=new T.Matrix4();o.onBeforeRender=(r,s,c,g,m)=>{if(m!==M.vel)return;m.uniforms.pm.value.copy(o.userData.pm);m.uniforms.has.value=g.attributes.before?1:0;m.uniformsNeedUpdate=true}}});b.root.visible=false;return b})()}
export function setBirds(a,b){const n=[rooster(a,0),rooster(b,1,a===b)];for(const k in flock)flock[k].root.visible=false;n.forEach(x=>x.root.visible=true);if(birds[0]!==n[0]||birds[1]!==n[1])fresh=true;birds=n;kinds=[a,b]}
export const showBird=(i,v)=>{birds[i].root.visible=v;for(let k=0;k<3;k++)contact[i*3+k].visible=v}
// Particles live in ring buffers and are a function of time since they were thrown.
function quads(n,attrs,mat){const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);for(const k in attrs)g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(attrs[k].d),attrs[k].s));g.instanceCount=n;const m=new T.Mesh(g,mat);m.frustumCulled=false;scene.add(m);return m}
const j=a=>(rnd()-.5)*2*a,empty=(n,s)=>({d:new Float32Array(n*s).fill(-99),s}),ND=700,NF=60;let D_,F_,di=0,fi=0
const put=(m,k,i,v)=>{const a=m.geometry.attributes[k];a.array.set(v,i*a.itemSize);a.needsUpdate=true}
export function emit(e){
 const q={step:[3,.10,.10],launch:[26,.70,.26],land:[34,.95,.28],hit:[5,.35,.18]}[e.type];if(!q)return;const p=e.power??.5;if((e.type==='step'||e.type==='land'||e.type==='launch')&&wetAt(e.x,e.z)>.18){splash(e,p);return}if(e.type==='step'&&p<.25)return
 const m=Math.round(q[0]*(e.type==='step'?p*2:.5+p*.7));for(let i=0;i<m;i++){const a=rnd()*2*PI,r=rnd(),sp=q[1]*(.35+.9*r)*(.6+.6*p);put(D_,'o',di,[e.x+cos(a)*.05,e.type==='hit'?max(.05,e.y-.05):.012+.02*rnd(),e.z+sin(a)*.05,e.t+rnd()*.05]);put(D_,'v',di,[cos(a)*sp,(.06+.30*rnd()*rnd())*(e.type==='step'?.5:1),sin(a)*sp,.8+1.3*rnd()]);put(D_,'k',di,[rnd(),q[2]*(.55+.8*rnd()),(e.type==='step'?.10:e.type==='hit'?.05:.11)*(.6+.6*rnd()),rnd()*6.28]);di=(di+1)%ND}
 if(e.type==='hit'&&!e.blocked){const c0=new T.Color(ROOSTERS[kinds[e.i]].pal.hackle[0][1]),C=[c0.r*.55,c0.g*.55,c0.b*.55];for(let i=0;i<(e.move==='finish'?26:p>1?9:p>.6?4:p>.4?2:1);i++){const a=rnd()*6.28,s=.25+.5*rnd(),f=.7+.6*rnd();put(F_,'o',fi,[e.x+j(.05),e.y+j(.05),e.z+j(.05),e.t]);put(F_,'v',fi,[cos(a)*s,.35+.6*rnd(),sin(a)*s,5+4*rnd()]);put(F_,'k',fi,[rnd()*6.28,1.5+3*rnd(),.020+.018*rnd(),rnd()*6.28]);put(F_,'cl',fi,C.map(c=>c*f));fi=(fi+1)%NF}}
 if(e.type==='super')sparks(e,60,1);if(e.type==='hit'&&p>.7)sparks(e,e.move==='finish'?90:24,p)
 if(e.type==='hit')excite=Math.min(1.2,max(excite,p*(e.level==='down'?1.3:1)))
}
let excite=0,E_,ei=0;const NE=420
// Pourusham: gold embers. They gather on a bird with a full meter and burst with a super.
function embers(){E_=quads(NE,{o:empty(NE,4),v:empty(NE,4)},new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:U.f},vertexShader:`attribute vec4 o,v;uniform float t;varying vec2 q;varying float k;void main(){float a=t-o.w,L=.5+fract(o.w*91.7)*.7;q=uv*2.-1.;if(a<0.||a>L){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 p=o.xyz+v.xyz*(1.-exp(-2.6*a))/2.6+vec3(.03*sin(a*9.+o.x*40.),.22*a*a,.03*cos(a*8.+o.z*40.));p.y=max(p.y,.01);vec4 m=viewMatrix*vec4(p,1.);m.xy+=position.xy*v.w*(1.-.6*a/L);gl_Position=projectionMatrix*m;k=smoothstep(0.,.05,a)*(1.-a/L);}`,fragmentShader:`varying vec2 q;varying float k;void main(){float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(mix(vec3(2.6,.75,.12),vec3(4.2,2.7,1.0),pow(1.-r,2.))*k*(1.-r),1.);}`}))}
const spark=(x,y,z,vx,vy,vz,s)=>{put(E_,'o',ei,[x,y,z,U.f.value]);put(E_,'v',ei,[vx,vy,vz,s]);ei=(ei+1)%NE}
function sparks(e,n,p){for(let i=0;i<n;i++){const a=rnd()*2*PI,u=rnd()*2-1,s=(.5+1.6*rnd())*p,c=sqrt(1-u*u);spark(e.x+cos(a)*c*.1,max(.02,e.y+u*.1),e.z+sin(a)*c*.1,cos(a)*c*s,.3+u*s*.7,sin(a)*c*s,.010+.016*rnd())}}
export function aura(b,k=1){if(rnd()>.55*k)return;const a=rnd()*2*PI;spark(b.x+cos(a)*.16,.03+rnd()*.35,b.z+sin(a)*.16,cos(a)*.05,.25+.3*rnd(),sin(a)*.05,.008+.010*rnd())}
export const dim=v=>{U.dim.value=v}
// Day to night: 0 is the fight in full dawn, 1 is the dark ring behind the menus, lit low from behind.
export const mood=v=>{U.mood.value=v;const m=(a,b)=>a+(b-a)*v;sun.intensity=m(6.4,5.2);scene.environmentIntensity=m(.60,.20);fill.intensity=m(1.15,.62);rimL.intensity=m(.7,1.5);fill.color.setRGB(1,m(.84,.62),m(.66,.36));scene.background.setRGB(m(.961,.03),m(.760,.018),m(.551,.014))}
// Solid letters in the ring, red lacquer over bright edges, split by a glowing cut.
let logo_;export function logo(o){if(!o){if(logo_)logo_.visible=false;return}
 if(!logo_){logo_=new T.Group();const face=new T.MeshStandardMaterial({color:0x9c140c,roughness:.42,metalness:.15}),edge=new T.MeshStandardMaterial({color:0xf0b45a,roughness:.34,metalness:.55});
  face.onBeforeCompile=s=>{s.uniforms.uf=U.f;s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');s.fragmentShader=GN+'varying vec3 vP;uniform float uf;\n'+s.fragmentShader.replace('#include <map_fragment>',`float gr=vn(vP.xy*9.)*.6+vn(vP.xy*34.)*.4;diffuseColor.rgb*=.62+.75*gr;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.03,.022),smoothstep(.60,.78,gr+.22*(1.-vP.y)));`)
   .replace('#include <emissivemap_fragment>',`float cut=vP.y-(.30+vP.x*.155)+.012*(vn(vP.xy*22.)-.5),cw=.013;float hot=1.-smoothstep(cw*.4,cw,abs(cut));totalEmissiveRadiance+=vec3(.42,.040,.018)*(.55+.75*vP.y)*(.45+.8*gr)+vec3(7.,2.1,.45)*hot*(.75+.25*sin(uf*2.3+vP.x*5.))+vec3(1.1,.20,.03)*exp(-abs(cut)*26.);`)}
  let x=-WIDTH/2;for(const[w,p,h]of LETTERS){const s=new T.Shape(p.map(q=>new T.Vector2(...q)));s.holes=h.map(r=>new T.Path(r.map(q=>new T.Vector2(...q))));const g=new T.ExtrudeGeometry(s,{depth:.17,bevelThickness:.014,bevelSize:.012,bevelOffset:-.012,bevelSegments:2,curveSegments:1});g.translate(x,0,-.085);const m=new T.Mesh(g,[face,edge]);m.castShadow=m.receiveShadow=true;logo_.add(m);x+=w+GAP}scene.add(logo_)}
 logo_.visible=true;logo_.position.set(o.x??0,o.y??0,o.z??-1.05);logo_.scale.setScalar(o.s??1);logo_.rotation.y=o.r??0}
// A name written across the air behind a bird, so feathers pass in front of it.
let ban;export function banner(text,colour){if(!text){if(ban)ban.m.visible=false;return}
 if(!ban){const c=document.createElement('canvas');c.width=2048;c.height=512;const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,alphaTest:.35,alphaToCoverage:true,transparent:false}));m.renderOrder=1;scene.add(m);ban={c,map,m,key:''}}
 ban.m.visible=true;const key=text+colour;if(ban.key!==key){ban.key=key;ban.at=U.f.value;const x=ban.c.getContext('2d');x.clearRect(0,0,2048,512);let f=520;x.font=`900 italic ${f}px BI`;const w0=x.measureText(text).width;f=Math.min(f,f*1960/w0);x.font=`900 italic ${f}px BI`;const w=x.measureText(text).width,H=f*.70;x.textBaseline='alphabetic';const g=x.createLinearGradient(0,30,0,30+H);g.addColorStop(0,colour);g.addColorStop(1,'#3a0f08');x.fillStyle=g;x.fillText(text,24,30+H);ban.w=(w+40)/2048;ban.h=(H+50)/512;ban.asp=(w+40)/(H+50);ban.map.repeat.set(ban.w,ban.h);ban.map.offset.set(0,1-ban.h);ban.map.needsUpdate=true}}
// Place it on the screen: centre in clip space, share of the picture it may fill, distance from the lens.
export function setBanner(nx,ny,mw,mh,D){if(!ban?.m.visible)return;const a=V(nx,ny,.5).unproject(cam).sub(cam.position),f=cam.getWorldDirection(new T.Vector3());a.multiplyScalar(D/a.dot(f));const H=2*D*tan(cam.fov*PI/360),W=H*cam.aspect,u=clamp((U.f.value-ban.at)/.5),e=1-(1-u)**4;let h=mh*H,w=h*ban.asp;if(w>mw*W){w=mw*W;h=w/ban.asp}ban.m.position.copy(cam.position).add(a);ban.m.quaternion.copy(cam.quaternion);ban.m.position.addScaledVector(V(1,0,0).applyQuaternion(cam.quaternion),(1-e)*-.35*W);ban.m.scale.set(w,h,1);ban.m.material.color.setScalar(.2+.8*e)}
export const cheer=x=>{excite=max(excite,x)}
function dust(){
 D_=quads(ND,{o:empty(ND,4),v:empty(ND,4),k:empty(ND,4)},new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t,sun:{value:SUN}},vertexShader:`attribute vec4 o,v,k;uniform float t;uniform vec3 sun;varying vec2 q;varying vec4 c;varying float ph;void main(){float a=t-o.w,L=v.w;q=uv*2.-1.;c=vec4(0.);if(a<0.||a>L){gl_Position=vec4(2.,2.,2.,1.);return;}float d=(1.-exp(-3.2*a))/3.2;vec3 p=o.xyz+vec3(v.x*d,v.y*d+.018*a,v.z*d)+vec3(.05,0.,.025)*a;float s=k.y*(.28+1.25*(1.-exp(-2.4*a)));p.y=max(p.y,s*.18);vec4 m=viewMatrix*vec4(p,1.);float r=k.w+a*(k.x-.5)*.9;m.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy*s;gl_Position=projectionMatrix*m;vec3 view=normalize(p-cameraPosition);float f=pow(max(0.,dot(view,sun)),5.);c=vec4(vec3(.60,.38,.22)*(.55+2.1*f),k.z*smoothstep(0.,.05,a)*pow(1.-a/L,1.7)*smoothstep(.12,.45,-m.z));ph=k.x*40.;}`,fragmentShader:GN+`varying vec2 q;varying vec4 c;varying float ph;void main(){float r=length(q),n=vn(q*2.3+ph)*.55+vn(q*6.+ph*2.)*.3+vn(q*15.+ph)*.15;float a=c.a*smoothstep(1.,.0,r+1.1*(n-.42))*(.35+1.3*n);if(a<.002)discard;gl_FragColor=vec4(c.rgb,a);}`}))
}
function feathers(){
 F_=quads(NF,{o:empty(NF,4),v:empty(NF,4),k:empty(NF,4),cl:empty(NF,3)},new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:U.t},vertexShader:`attribute vec4 o,v,k;attribute vec3 cl;uniform float t;varying vec2 q;varying vec3 c;void main(){float a=t-o.w;q=uv*2.-1.;if(a<0.||a>v.w){gl_Position=vec4(2.,2.,2.,1.);return;}float d=(1.-exp(-2.6*a))/2.6;vec3 p=o.xyz+v.xyz*d;p.y-=.30*max(0.,a-.25);float g=step(.012,p.y);p.x+=.05*sin(a*3.+k.x)*g;p.z+=.05*cos(a*2.6+k.x)*g;p.y=max(p.y,.010);float x=(k.x+a*k.y)*g,y=k.w+a*1.3*g;vec3 l=vec3(position.x*k.z*2.4,0.,position.y*k.z*.8);l.y=.25*l.x*l.x/k.z;l=vec3(l.x*cos(x)-l.y*sin(x),l.x*sin(x)+l.y*cos(x),l.z);l=vec3(l.x*cos(y)+l.z*sin(y),l.y,-l.x*sin(y)+l.z*cos(y));gl_Position=projectionMatrix*viewMatrix*vec4(p+l,1.);c=cl*(1.+1.1*abs(sin(x+y)));}`,fragmentShader:GN+`varying vec2 q;varying vec3 c;void main(){float w=.92*sqrt(max(0.,1.-q.x*q.x))*(.75-.25*q.x);if(abs(q.y)>w*(.75+.4*vn(vec2(q.x*16.,q.y*2.))))discard;gl_FragColor=vec4(c*(.6+.6*vn(vec2(q.x*40.+abs(q.y)*8.,1.)))*(1.-.6*smoothstep(.10,.0,abs(q.y))),1.);}`}))
}
// Drops thrown up where a foot meets the water.
let W_,wi=0;const NW=260
function spray(){W_=quads(NW,{o:empty(NW,4),v:empty(NW,4)},new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t,sun:{value:SUN}},vertexShader:`attribute vec4 o,v;uniform float t;uniform vec3 sun;varying vec2 q;varying float f;void main(){float a=t-o.w;q=uv*2.-1.;vec3 p=o.xyz+v.xyz*a;p.y-=4.9*a*a;if(a<0.||a>.9||p.y<.001){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 m=viewMatrix*vec4(p,1.);vec3 dir=(viewMatrix*vec4(v.xyz-vec3(0.,9.8*a,0.),0.)).xyz;vec2 u=normalize(dir.xy+1e-4);float st=1.+length(dir.xy)*.9;m.xy+=(u*position.x*st+vec2(-u.y,u.x)*position.y)*v.w*2.;gl_Position=projectionMatrix*m;f=pow(max(0.,dot(normalize(p-cameraPosition),sun)),3.);}`,fragmentShader:`varying vec2 q;varying float f;void main(){float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(mix(vec3(.34,.27,.21),vec3(1.6,1.25,.85),.25+.75*f)*(.55+.9*smoothstep(.5,.0,length(q-vec2(-.25,.3)))),(1.-r)*.85);}`}))}
function splash(e,p){const n=Math.round((e.type==='step'?7:26)*(.5+p));for(let i=0;i<n;i++){const a=rnd()*2*PI,s=(.25+.75*rnd())*(e.type==='step'?.55:1.15);put(W_,'o',wi,[e.x+cos(a)*.03,.006,e.z+sin(a)*.03,e.t+.02*rnd()]);put(W_,'v',wi,[cos(a)*s,(.5+1.1*rnd())*(e.type==='step'?.7:1.2),sin(a)*s,.0018+.0034*rnd()**2]);wi=(wi+1)%NW}}
function motes(){
 const n=620,o=[],k=[];for(let i=0;i<n;i++){o.push(j(2.6),.04+1.5*rnd()**1.4,j(2.6),rnd()*6.28);k.push(.0012+.0022*rnd(),.3+rnd(),rnd()*6.28,rnd())}
 quads(n,{o:{d:o,s:4},k:{d:k,s:4}},new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:U.f,sun:{value:SUN}},vertexShader:`attribute vec4 o,k;uniform float t;uniform vec3 sun;varying vec2 q;varying float a;void main(){q=uv*2.-1.;vec3 p=o.xyz+.16*vec3(sin(t*.23*k.y+o.w),.5*sin(t*.31*k.y+k.z),cos(t*.19*k.y+o.w));p.x=mod(p.x+t*.035+2.6,5.2)-2.6;vec4 m=viewMatrix*vec4(p,1.);m.xy+=position.xy*k.x*2.;gl_Position=projectionMatrix*m;float f=pow(max(0.,dot(normalize(p-cameraPosition),sun)),4.);a=(.05+1.25*f)*(.5+.5*sin(t*2.*k.y+k.z*3.))*smoothstep(.2,.7,-m.z);}`,fragmentShader:`varying vec2 q;varying float a;void main(){float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.80,.52)*a*(1.-r),1.);}`}))
}
// ---------- image ----------
const FS=new T.Scene(),FC=new T.OrthographicCamera(-1,1,1,-1,0,1),fsq=new T.Mesh(new T.PlaneGeometry(2,2));fsq.frustumCulled=false;FS.add(fsq)
const sh=(u,f,o={})=>new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;\n'+f,...o})
let rt={},M={},size=[0,0]
const LX=V(0,1,0).cross(SUN).normalize(),LY=SUN.clone().cross(LX).normalize(),PV=new T.Matrix4(),VP=new T.Matrix4(),IVP=new T.Matrix4();let fresh=true
export const cutTo=()=>{fresh=true}
function pipeline(){
 M.dof=sh({c:{value:null},d:{value:null},px:{value:V()},nf:{value:V()},l:{value:V()},w:{value:1}},`uniform sampler2D c,d;uniform vec3 px,nf,l;uniform float w;
 float z(vec2 p){float n=texture2D(d,p).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-n*(nf.y-nf.x));}
 float coc(float z){return clamp(l.y*(1./l.x-1./z),-l.z,l.z);}
 void main(){float z0=z(v),c0=coc(z0),a0=abs(c0);vec3 s=texture2D(c,v).rgb;float W=1.,near=0.,tw=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));float R=max(a0,l.z*.55);
  for(int i=0;i<36;i++){float r=sqrt((float(i)+.5)/36.)*R,a=float(i)*2.39996+tw;vec2 q=v+vec2(cos(a),sin(a))*r*px.xy;float zi=z(q),ci=coc(zi),k=smoothstep(r-1.,r+1.,abs(ci));if(ci>0.&&zi>z0)k=min(k,smoothstep(r-1.,r+1.,a0));vec3 t=texture2D(c,q).rgb;t=min(t,vec3(9.));k*=1.+.25*dot(t,vec3(.33));s+=t*k;W+=k;}
  gl_FragColor=vec4(s/W*w,1.);}`,{})
 const ZG='uniform sampler2D d;uniform vec3 nf;float z(vec2 p){float n=texture2D(d,p).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-n*(nf.y-nf.x));}',VP3='uniform mat4 ip;vec3 vp(vec2 p){vec4 q=ip*vec4(p*2.-1.,texture2D(d,p).r*2.-1.,1.);return q.xyz/q.w;}'
 // Occlusion: how much of the sky each point can see, from the depth image. Reach is in metres.
 M.ao=sh({d:{value:null},nf:{value:V()},ip:{value:new T.Matrix4()},px:{value:V()},k:{value:1}},ZG+VP3+`uniform vec3 px;uniform float k;
  void main(){float z0=z(v);if(z0>7.5){gl_FragColor=vec4(1.);return;}vec3 p=vp(v),a=vp(v+vec2(px.x,0.))-p,b=p-vp(v-vec2(px.x,0.)),c=vp(v+vec2(0.,px.y))-p,e=p-vp(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
   float an=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),o=0.,W=0.;
   for(int i=0;i<16;i++){float u=(float(i)+.5)/16.,r=mix(.012,.24,u*u),q=float(i)*2.39996+an;vec2 s=v+vec2(cos(q),sin(q))*r*k/z0*vec2(px.x/px.y,1.);vec3 t=vp(s)-p;float l=length(t),f=max(0.,dot(t,n)/(l+1e-4)-.10)*smoothstep(.34,.05,l);o+=f;W+=1.;}
   gl_FragColor=vec4(vec3(clamp(1.-1.75*o/W,0.,1.)),1.);}`)
 // Light in the air: walk from the lens to the surface and ask at each step whether the sun gets there.
 M.vol=sh({d:{value:null},sm:{value:null},smM:{value:new T.Matrix4()},iv:{value:new T.Matrix4()},cp:{value:V()},sd:{value:SUN},ck:L.ck,t:L.t,zm:L.zoom},FROND+`#include <packing>
  uniform sampler2D d,sm;uniform mat4 smM,iv;uniform vec3 cp,sd;uniform vec2 ck;uniform float t,zm;
  void main(){vec4 q=iv*vec4(v*2.-1.,texture2D(d,v).r*2.-1.,1.);vec3 e=q.xyz/q.w,D=e-cp;float len=min(length(D),6.2);D=normalize(D);float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),s=0.,dl=len/20.;
   for(int i=0;i<20;i++){vec3 p=cp+D*(float(i)+j)*dl;vec4 c=smM*vec4(p,1.);vec2 lp=(c.xy-.5)*vec2(${SHADOW.w.toFixed(1)},${SHADOW.h.toFixed(1)})/zm+ck;float g=smoothstep(.43,.62,frond(lp,t));if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.)g*=step(c.z-.0008,unpackRGBAToDepth(texture2D(sm,c.xy)));
    float den=exp(-max(0.,p.y)*.85)*(.65+.7*ck_n(p.xz*1.7+vec2(t*.09,p.y*2.)));s+=g*den*dl;}
   float mu=dot(D,sd),ph=.030+.26*pow(max(0.,mu),5.)+.10*pow(max(0.,mu),2.);gl_FragColor=vec4(vec3(1.,.70,.40)*s*ph,1.);}`)
 // Smooth the two half-size images without bleeding across edges.
 M.wide=sh({c:{value:null},d:{value:null},nf:{value:V()},px:{value:V()}},ZG+`uniform sampler2D c;uniform vec3 px;void main(){float z0=z(v),W=0.;vec3 s=vec3(0.);for(int i=-4;i<=4;i++){vec2 p=v+px.xy*float(i);float w=exp(-float(i*i)/9.)*max(.0005,1.-abs(z(p)-z0)*px.z);s+=texture2D(c,p).rgb*w;W+=w;}gl_FragColor=vec4(s/W,1.);}`)
 M.mix=sh({c:{value:null},ao:{value:null},vo:{value:null},k:{value:V()}},`uniform sampler2D c,ao,vo;uniform vec3 k;void main(){vec3 x=texture2D(c,v).rgb;float a=mix(1.,texture2D(ao,v).r,k.x);x*=mix(vec3(1.),pow(vec3(a),vec3(.92,1.02,1.12)),1.);gl_FragColor=vec4(x+texture2D(vo,v).rgb*k.y,1.);}`)
 // Screen motion of each bird part since the last frame.
 M.vel=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{pm:{value:new T.Matrix4()},has:{value:0},pv:{value:new T.Matrix4()}},vertexShader:`#include <common>
  #include <morphtarget_pars_vertex>
  attribute vec3 before;uniform mat4 pm,pv;uniform float has;varying vec4 a,b;void main(){
  #include <morphinstance_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  a=projectionMatrix*modelViewMatrix*vec4(transformed,1.);b=pv*pm*vec4(has>.5?before:transformed,1.);gl_Position=a;}`,fragmentShader:'varying vec4 a,b;void main(){gl_FragColor=vec4((a.xy/a.w-b.xy/b.w)*.5,1.,1.);}'})
 // Largest motion near each pixel, so a smear can leave the outline of what moved.
 M.big=sh({c:{value:null},px:{value:V()}},`uniform sampler2D c;uniform vec3 px;void main(){vec2 b=vec2(0.);for(int i=0;i<16;i++){vec2 s=texture2D(c,v+(vec2(i%4,i/4)-1.5)*px.xy).xy;if(dot(s,s)>dot(b,b))b=s;}gl_FragColor=vec4(b,0.,1.);}`)
 M.smear=sh({c:{value:null},vl:{value:null},vn:{value:null},d:{value:null},cam:{value:new T.Matrix4()},sh:{value:.5},asp:{value:1},px:{value:V()}},`uniform sampler2D c,vl,vn,d;uniform mat4 cam;uniform float sh,asp;uniform vec3 px;
  vec2 still(vec2 p){vec4 q=vec4(p*2.-1.,texture2D(d,p).r*2.-1.,1.),o=cam*q;return(q.xy-o.xy/o.w)*.5;}
  vec2 vel(vec2 p){vec4 s=texture2D(vl,p);vec2 m=s.z>.5?s.xy:still(p);return m*sh;}
  void main(){vec2 own=vel(v),n=texture2D(vn,v).xy*sh;if(dot(own,own)>dot(n,n))n=own;vec2 S=vec2(asp,1.);float l=length(n*S);if(l>.036)n*=.036/l;l=min(l,.036);vec4 x=vec4(texture2D(c,v).rgb,1.);if(l<px.y*.7){gl_FragColor=x;return;}
   float j=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)*.7,ol=length(own*S);
   for(int i=0;i<21;i++){float t=(float(i)+.5+j)/21.-.5;vec2 p=v+n*t;float D=abs(t)*l,w=max(smoothstep(-.003,.003,length(vel(p)*S)*.5-D),smoothstep(-.003,.003,ol*.5-D));vec3 s=min(texture2D(c,p).rgb,vec3(9.));x+=vec4(s*w,w);}
   gl_FragColor=vec4(x.rgb/x.a,1.);}`)
 M.down=sh({c:{value:null},px:{value:V()},th:{value:0}},`uniform sampler2D c;uniform vec3 px;uniform float th;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++)s+=texture2D(c,v+px.xy*(vec2(i&1,i>>1)*2.-1.)).rgb*.25;float l=max(s.r,max(s.g,s.b));s*=mix(1.,smoothstep(.75,2.2,l),th);gl_FragColor=vec4(min(s,vec3(12.)),1.);}`)
 M.blur=sh({c:{value:null},px:{value:V()}},`uniform sampler2D c;uniform vec3 px;void main(){vec3 s=vec3(0.);float W=0.;for(int i=-6;i<=6;i++){float w=exp(-float(i*i)/14.);s+=texture2D(c,v+px.xy*float(i)).rgb*w;W+=w;}gl_FragColor=vec4(s/W,1.);}`)
 M.out=sh({c:{value:null},b1:{value:null},b2:{value:null},f:{value:0},e:{value:1},fade:{value:1},sunp:{value:V()},asp:{value:1}},`uniform sampler2D c,b1,b2;uniform float f,e,fade,asp;uniform vec3 sunp;
 float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
 vec3 aces(vec3 x){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(B*x,0.,1.);}
 void main(){vec2 q=v-.5;vec3 x=texture2D(c,v).rgb;x+=texture2D(b1,v).rgb*.10+texture2D(b2,v).rgb*.13;
  vec2 g=(v-sunp.xy)*vec2(asp,1.);x+=vec3(1.,.58,.27)*sunp.z*(.30*exp(-dot(g,g)*2.2)+.05);
  x*=e;x=aces(x*1.55);float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,1.06);x=mix(x*vec3(.93,.99,1.07),x*vec3(1.035,1.,.95),smoothstep(.05,.6,l));x=mix(x,x*x*(3.-2.*x),.22);
  x*=1.-.55*pow(length(q*vec2(1.,.85))*1.32,3.2);x=mix(12.92*x,1.055*pow(max(x,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,x));
  x+=(h(v*vec2(1.7,1.)+fract(f*.731))-.5)*.020*(1.-.5*l);gl_FragColor=vec4(x*fade,1.);}`)
}
export function resize(w,h,ratio=1){
 R.setPixelRatio(ratio);R.setSize(w,h,false);w=Math.round(w*ratio);h=Math.round(h*ratio);if(size[0]===w&&size[1]===h)return;size=[w,h];for(const k in rt){rt[k].depthTexture?.dispose();rt[k].dispose()}
 const mk=(a,b,o={})=>new T.WebGLRenderTarget(max(1,a|0),max(1,b|0),{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o})
 rt.s=mk(w,h,{samples:4,depthBuffer:true});rt.s.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);rt.a=mk(w,h);rt.m=mk(w,h);rt.b=mk(w,h);for(const k of['o1','o2','v1','v2'])rt[k]=mk(w/2,h/2);rt.vl=mk(w/2,h/2,{depthBuffer:true});rt.t1=mk(w/8,h/8);rt.t2=mk(w/32,h/32);rt.t3=mk(w/32,h/32);rt.mir=mk(w/2,h/2,{depthBuffer:true});mirror.t.value=rt.mir.texture;fresh=true;for(const[k,d]of[['q1',4],['q2',4],['r1',16],['r2',16]])rt[k]=mk(w/d,h/d)
}
const pass=(m,to)=>{fsq.material=m;R.setRenderTarget(to);R.render(FS,FC)},pv=V()
// Close shots gather the shadow map around one spot, so its grain stays finer than the picture's. null: the whole fight.
let lamp=null;export function focusLight(x,z,k=1,size=2048){lamp=k>1?{x,z}:null;const c=sun.shadow.camera,w=SHADOW.w/2/k,h=SHADOW.h/2/k;if(L.zoom.value!==k){L.zoom.value=k;c.left=-w;c.right=w;c.top=h;c.bottom=-h;c.updateProjectionMatrix()}if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null}}
export function place(s,t,f,dt){
 birds.forEach((b,i)=>{b.pose(s[i],s[1-i].head)
  const o=contact[i*3];o.position.set(s[i].p.x,.0015,s[i].p.z);o.scale.set(.62,.42,1);o.rotation.z=s[i].yaw;o.material.opacity=(FX.ao?.34:.60)*exp(-3.4*max(0,s[i].p.y-.2))
  s[i].feet.forEach((q,n)=>{const c=contact[i*3+1+n];c.position.set(q.p.x+.01*cos(s[i].yaw),.002,q.p.z);c.scale.set(.17,.13,1);c.material.opacity=(FX.ao?.42:.7)*exp(-26*max(0,q.p.y-.012))})})
 const m=lamp?V(lamp.x,.3,lamp.z):s[0].p.clone().add(s[1].p).multiplyScalar(.5).setY(.2);sun.target.position.copy(m);sun.position.copy(m).addScaledVector(SUN,5)
 L.ck.value.set(m.dot(LX),m.dot(LY));L.t.value=f;L.soft.value=FX.soft;L.sss.value=FX.sss*(1-.45*U.mood.value);excite*=exp(-dt*.9);U.t.value=t;U.f.value=f;U.x.value=excite
}
export function picture(c,look){
 const [w,h]=size,sh0=sun.shadow.map;R.autoClear=true;if(c.cut)fresh=true
 L.dapple.value=FX.shafts
 // Flat mirror: the same scene from below the ground, half size.
 if(FX.mirror&&sh0){const k=mirror.cam;k.position.copy(cam.position);k.position.y*=-1;k.up.set(0,-1,0);const d=cam.getWorldDirection(pv);k.lookAt(k.position.x+d.x,k.position.y-d.y,k.position.z+d.z);k.projectionMatrix.copy(cam.projectionMatrix);k.projectionMatrixInverse.copy(cam.projectionMatrixInverse);k.updateMatrixWorld();k.matrixWorldInverse.copy(k.matrixWorld).invert()
  mirror.m.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);R.shadowMap.autoUpdate=false;mirror.on.value=0;R.setRenderTarget(rt.mir);R.render(scene,k);R.shadowMap.autoUpdate=true}
 mirror.on.value=FX.mirror&&sh0?1:0
 R.setRenderTarget(rt.s);R.render(scene,cam)
 const dt=rt.s.depthTexture,nf=(m)=>{m.uniforms.d.value=dt;m.uniforms.nf?.value.set(cam.near,cam.far,0);return m.uniforms},smooth=(a,b,k)=>{const u=nf(M.wide);for(let i=0;i<2;i++){u.c.value=(i?b:a).texture;u.px.value.set(i?0:1/a.width,i?1/a.height:0,k);pass(M.wide,i?a:b)}}
 VP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);IVP.copy(VP).invert()
 if(FX.ao){const u=nf(M.ao);u.ip.value.copy(cam.projectionMatrixInverse);u.px.value.set(1/w,1/h,0);u.k.value=.5*cam.projectionMatrix.elements[5];pass(M.ao,rt.o1);smooth(rt.o1,rt.o2,9)}
 if(FX.shafts&&sun.shadow.map){const u=nf(M.vol);u.sm.value=sun.shadow.map.texture;u.smM.value.copy(sun.shadow.matrix);u.iv.value.copy(IVP);u.cp.value.copy(cam.position);pass(M.vol,rt.v1);smooth(rt.v1,rt.v2,2)}
 {const u=M.mix.uniforms;u.c.value=rt.s.texture;u.ao.value=rt.o1.texture;u.vo.value=rt.v1.texture;u.k.value.set(FX.ao,FX.shafts*(1-.80*U.mood.value),0);pass(M.mix,rt.m)}
 const u=M.dof.uniforms,D=max(.12,pv.copy(c.focus||V()).sub(cam.position).dot(cam.getWorldDirection(new T.Vector3())));u.c.value=rt.m.texture;u.d.value=dt;u.px.value.set(1/w,1/h,0);u.nf.value.set(cam.near,cam.far,0);u.l.value.set(D,(c.ap??.004)*h/(2*tan(cam.fov*PI/360)),h*.018);u.w.value=1;pass(M.dof,rt.a)
 // Shutter open for 1/170 s: enough to smear a kick, short enough to read it.
 let pic=rt.a;if(FX.blur){const k=1/170/max(1/240,look.dt||1/60);if(!fresh&&look.dt>0){M.vel.uniforms.pv.value.copy(PV);cam.layers.set(1);scene.overrideMaterial=M.vel;const bg=scene.background;scene.background=null;R.setClearColor(0,0);R.shadowMap.autoUpdate=false;R.setRenderTarget(rt.vl);R.clear();R.render(scene,cam);R.shadowMap.autoUpdate=true;scene.background=bg;scene.overrideMaterial=null;cam.layers.set(0);cam.layers.enable(2)
   const b=M.big.uniforms;b.c.value=rt.vl.texture;b.px.value.set(2/w,2/h,0);pass(M.big,rt.t1);b.c.value=rt.t1.texture;b.px.value.set(8/w,8/h,0);pass(M.big,rt.t2);b.c.value=rt.t2.texture;b.px.value.set(20/w,20/h,0);pass(M.big,rt.t3)
   const u=M.smear.uniforms;u.c.value=rt.a.texture;u.vl.value=rt.vl.texture;u.vn.value=rt.t3.texture;u.d.value=dt;u.cam.value.multiplyMatrices(PV,IVP);u.sh.value=k;u.asp.value=w/h;u.px.value.set(1/w,1/h,0);pass(M.smear,rt.b);pic=rt.b}}
 if(look.dt!==0||fresh){PV.copy(VP);birds.forEach(b=>b.root.traverse(o=>{if(o.isMesh)o.userData.pm.copy(o.matrixWorld)}));fresh=false}
 const d=M.down.uniforms;d.c.value=pic.texture;d.px.value.set(1/w,1/h,0);d.th.value=1;pass(M.down,rt.q1)
 const bl=(a,b,k)=>{const u=M.blur.uniforms,W=a.width,H=a.height;for(let i=0;i<k;i++){u.c.value=a.texture;u.px.value.set(1/W,0,0);pass(M.blur,b);u.c.value=b.texture;u.px.value.set(0,1/H,0);pass(M.blur,a)}}
 bl(rt.q1,rt.q2,1);d.c.value=rt.q1.texture;d.px.value.set(2/w*2,2/h*2,0);d.th.value=0;pass(M.down,rt.r1);bl(rt.r1,rt.r2,2)
 const o=M.out.uniforms;o.c.value=pic.texture;o.b1.value=rt.q1.texture;o.b2.value=rt.r1.texture;o.f.value=look.f;o.fade.value=look.fade??1;o.asp.value=w/h
 pv.copy(cam.position).addScaledVector(SUN,20);const face=max(0,cam.getWorldDirection(new T.Vector3()).dot(SUN));pv.project(cam);o.sunp.value.set(pv.x*.5+.5,pv.y*.5+.5,face>.2?(FX.shafts?.16:.40)*sm(.35,.95,face)*(1-.7*U.mood.value):0);pass(M.out,null)
}
const sm=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export const canvasSize=()=>size
