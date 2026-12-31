// Ring, light, dust and the image pipeline: HDR, depth of field, sub-frame blur, bloom, grade.
import * as T from 'three'
import {bird,rnd} from './bird.js'
import {V,clamp} from './solve.js'
import {world,state,SHOTS} from './film.js'
import {RING} from './fight.js'
const {sin,cos,PI,min,max,exp,sqrt,tan}=Math,SUN=V(-3.3,2.45,-2.6).normalize()
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,16/9,.03,40)
let R,birds,U={t:{value:0},f:{value:0},x:{value:0}},contact,sun
const GN='float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n'
export function setup(canvas,art,redraw){
 R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;R.autoClear=true
 {const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(10,48,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(1.05,.84,.60),vec3(.52,.69,.98),smoothstep(-.02,.75,n.y));c=mix(c,vec3(.30,.18,.105),smoothstep(.02,-.12,n.y));float s=max(0.,dot(n,normalize(vec3(-.72,.42,-.56))));c+=vec3(1.,.64,.32)*(pow(s,6.)*1.7+pow(s,90.)*16.);gl_FragColor=vec4(c,1.);}`})))
  const p=new T.PMREMGenerator(R);scene.environment=p.fromScene(s,.03).texture;scene.environmentIntensity=.60}
 sun=new T.DirectionalLight(0xffc98c,6.4);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-2.6,right:2.6,top:2.3,bottom:-2.3,near:.5,far:10});sun.shadow.bias=-.0002;sun.shadow.normalBias=.0022;sun.shadow.radius=3;scene.add(sun,sun.target)
 const fill=new T.DirectionalLight(0xffecd4,1.15);fill.position.set(1.6,1.9,4);const side=new T.DirectionalLight(0xcfe0ff,.7);side.position.set(4,2,-1.5);scene.add(fill,side)
 const tex=k=>{const m=new T.TextureLoader().load(art[k],redraw);m.colorSpace=T.SRGBColorSpace;m.anisotropy=16;return m}
 {const m=tex('crowd');m.wrapS=T.MirroredRepeatWrapping;m.wrapT=T.MirroredRepeatWrapping;m.repeat.y=1.6;m.repeat.x=-3.06;m.offset.x=4.012
  const mat=new T.MeshBasicMaterial({map:m,side:T.BackSide})
  mat.onBeforeCompile=s=>{s.uniforms.uf=U.f;s.uniforms.ux=U.x;s.fragmentShader=GN+'uniform float uf,ux;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 q=vMapUv;float who=floor(q.x*44.),ph=h1(vec2(who,3.))*6.28,body=smoothstep(.06,.30,q.y)*(1.-smoothstep(.52,.60,q.y)),cell=sin(3.14159*fract(q.x*44.));
   q.y-=body*cell*(.0011*sin(uf*(1.1+h1(vec2(who,9.)))+ph)+ux*.0050*max(0.,sin(uf*(7.+3.*h1(vec2(who,5.)))+ph)));q.x+=body*cell*.0007*sin(uf*.8+ph*2.);
   vec4 k=vec4(0.);for(int i=0;i<12;i++){float a=float(i)*2.399,r=sqrt((float(i)+.5)/12.);k+=texture2D(map,q+vec2(cos(a)*.0011,sin(a)*.0032)*r,.2)/12.;}
   vec3 c=k.rgb;float odd=mod(floor(vMapUv.x),2.),mu=mix(fract(vMapUv.x),1.-fract(vMapUv.x),odd),mv=vMapUv.y>1.?2.-vMapUv.y:vMapUv.y,sd=length(vec2((mu-.0875)*2.6,mv-.907)),dup=max(odd,step(1.,vMapUv.y));c=mix(c,mix(min(c,vec3(.50,.36,.21)),vec3(.46,.34,.21),smoothstep(.13,.02,sd)),dup*smoothstep(.34,.16,sd));c=c*mix(.70,1.25,smoothstep(.25,.8,dot(c,vec3(.33))));c=mix(c,vec3(.78,.70,.60),smoothstep(.92,1.42,vMapUv.y));diffuseColor.rgb*=c*vec3(1.10,.97,.82)*1.12;`)}
  const w=new T.Mesh(new T.CylinderGeometry(4.15,4.15,3.77*1.6,160,1,true),mat);w.position.y=1.525+3.77*.3;w.rotation.y=.21;scene.add(w)}
 {const a=tex('soil');a.wrapS=a.wrapT=T.MirroredRepeatWrapping;a.repeat.set(6,6);const g=new T.MeshStandardMaterial({map:a,bumpMap:a,bumpScale:2.2,roughness:1,envMapIntensity:.5})
  g.onBeforeCompile=s=>{s.fragmentShader=GN+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 s1=texture2D(map,vMapUv).rgb,s2=texture2D(map,vMapUv.yx*.37+.21).rgb,s3=texture2D(map,vMapUv*.11+.4).rgb,s4=texture2D(map,vMapUv*3.3+.7).rgb;
   float l2=dot(s2,vec3(.33)),l3=dot(s3,vec3(.33));vec2 q=(vMapUv-3.)*2.;float d=length(q);
   vec3 c=s1*(.62+.95*l2)*(.70+.75*l3)*(.72+.75*dot(s4,vec3(.33)));
   float n=vn(q*3.+5.)*.6+vn(q*9.)*.4,scuff=smoothstep(.42,.78,n)*(1.-smoothstep(1.3,2.1,d));c*=1.-.24*scuff;
   float w=abs(d-${RING.toFixed(2)}+.05*(l3-.4)+.018*(vn(q*14.)-.5)),li=(1.-smoothstep(.014,.046,w))*smoothstep(.22,.60,dot(s1,vec3(.4))+.10*l2+.35*vn(q*26.));
   c=mix(vec3(dot(c,vec3(.3,.58,.12))),c,.72);c=mix(c,vec3(.86,.80,.70),li*.80);c=mix(c,vec3(.44,.29,.18)*(.75+.5*l2),smoothstep(2.6,4.1,d)*.5);
   diffuseColor.rgb*=c*vec3(.66,.585,.50);`)}
  const f=new T.Mesh(new T.PlaneGeometry(12,12),g);f.rotation.x=-PI/2;f.receiveShadow=true;scene.add(f)
  for(const j of[0,1]){const n=j?1500:760,o=new T.Object3D(),im=new T.InstancedMesh(j?new T.DodecahedronGeometry(1,0):new T.CylinderGeometry(.5,.5,1,5),new T.MeshStandardMaterial({roughness:.95}),n)
   for(let i=0;i<n;i++){const r=.2+3.7*sqrt(rnd()),a=rnd()*2*PI,s=rnd()**3;o.position.set(r*cos(a),.001,r*sin(a));o.rotation.set(j?rnd()*6:PI/2,rnd()*6,rnd()*6,'YXZ');j?o.scale.set(.0014+s*.008,.0010+s*.005,.0013+s*.007):o.scale.set(.0020,.025+.07*rnd(),.0014);if(!j)o.position.y=.0025;o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,new T.Color(j?0x7a5a42:0xd9b878).multiplyScalar(.5+.6*rnd()))}
   im.castShadow=im.receiveShadow=true;im.frustumCulled=false;scene.add(im)}}
 {const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.4,'#ffffff88');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,128,128);const map=new T.CanvasTexture(c)
  contact=Array.from({length:6},()=>{const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,color:0x0a0401,transparent:true,depthWrite:false}));o.rotation.x=-PI/2;scene.add(o);return o})}
 scene.background=new T.Color(.78*1.232,.70*1.086,.60*.918);birds=[bird(scene,0),bird(scene,1)];dust();feathers();motes();pipeline();return R
}
// Every particle is a function of time since its event, so the film can be scrubbed.
function quads(n,attrs,mat){const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);for(const k in attrs)g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(attrs[k].d),attrs[k].s));g.instanceCount=n;const m=new T.Mesh(g,mat);m.frustumCulled=false;scene.add(m);return m}
const j=a=>(rnd()-.5)*2*a
function dust(){
 const o=[],v=[],k=[];let n=0
 for(const e of world.events){const q={step:[3,.10,.10],launch:[34,.70,.26],land:[44,.95,.28],hit:[5,.35,.18]}[e.type];if(!q)continue;const p=e.power??.5,m=Math.round(q[0]*(e.type==='step'?p*2.2:.5+p*.7));if(e.type==='step'&&p<.22)continue
  for(let i=0;i<m;i++){const a=rnd()*2*PI,r=rnd(),sp=q[1]*(.35+.9*r)*(.6+.6*p);o.push(e.x+cos(a)*.05,e.type==='hit'?max(.05,e.y-.05):.012+.02*rnd(),e.z+sin(a)*.05,e.t+rnd()*.05);v.push(cos(a)*sp,(.06+.30*rnd()*rnd())*(e.type==='step'?.5:1),sin(a)*sp,.8+1.5*rnd()+(e.type==='step'?0:.5));k.push(rnd(),q[2]*(.55+.8*rnd()),(e.type==='step'?.10:e.type==='hit'?.05:.105)*(.6+.6*rnd()),rnd()*6.28);n++}}
 quads(n,{o:{d:o,s:4},v:{d:v,s:4},k:{d:k,s:4}},new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.t,sun:{value:SUN}},vertexShader:`attribute vec4 o,v,k;uniform float t;uniform vec3 sun;varying vec2 q;varying vec4 c;varying float ph;void main(){float a=t-o.w,L=v.w;q=uv*2.-1.;c=vec4(0.);if(a<0.||a>L){gl_Position=vec4(2.,2.,2.,1.);return;}float d=(1.-exp(-3.2*a))/3.2;vec3 p=o.xyz+vec3(v.x*d,v.y*d+.018*a,v.z*d)+vec3(.05,0.,.025)*a;float s=k.y*(.28+1.25*(1.-exp(-2.4*a)));p.y=max(p.y,s*.18);vec4 m=viewMatrix*vec4(p,1.);float r=k.w+a*(k.x-.5)*.9;m.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy*s;gl_Position=projectionMatrix*m;vec3 view=normalize(p-cameraPosition);float f=pow(max(0.,dot(view,sun)),5.);c=vec4(vec3(.60,.38,.22)*(.55+2.1*f),k.z*smoothstep(0.,.05,a)*pow(1.-a/L,1.7)*smoothstep(.12,.45,-m.z));ph=k.x*40.;}`,fragmentShader:GN+`varying vec2 q;varying vec4 c;varying float ph;void main(){float r=length(q),n=vn(q*2.3+ph)*.55+vn(q*6.+ph*2.)*.3+vn(q*15.+ph)*.15;float a=c.a*smoothstep(1.,.0,r+1.1*(n-.42))*(.35+1.3*n);if(a<.002)discard;gl_FragColor=vec4(c.rgb,a);}`}))
}
function feathers(){
 const o=[],v=[],k=[],c=[];let n=0;const C=[[.40,.29,.13],[.15,.055,.03]]
 for(const e of world.events){if(e.type!=='hit'||e.power<.35)continue;for(let i=0;i<3;i++){const a=rnd()*6.28,s=.25+.5*rnd();o.push(e.x+j(.08),e.y+.05+j(.08),e.z+j(.08),e.t);v.push(cos(a)*s,.35+.6*rnd(),sin(a)*s,3.2+rnd());k.push(rnd()*6.28,1.5+3*rnd(),.020+.018*rnd(),rnd()*6.28);const q=C[e.i],f=.7+.6*rnd();c.push(q[0]*f,q[1]*f,q[2]*f);n++}}
 quads(n,{o:{d:o,s:4},v:{d:v,s:4},k:{d:k,s:4},cl:{d:c,s:3}},new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:U.t},vertexShader:`attribute vec4 o,v,k;attribute vec3 cl;uniform float t;varying vec2 q;varying vec3 c;void main(){float a=t-o.w;q=uv*2.-1.;if(a<0.||a>v.w){gl_Position=vec4(2.,2.,2.,1.);return;}float d=(1.-exp(-2.6*a))/2.6;vec3 p=o.xyz+v.xyz*d;p.y-=.30*max(0.,a-.25);float g=step(.012,p.y);p.x+=.05*sin(a*3.+k.x)*g;p.z+=.05*cos(a*2.6+k.x)*g;p.y=max(p.y,.010);float x=(k.x+a*k.y)*g,y=k.w+a*1.3*g;vec3 l=vec3(position.x*k.z*2.4,0.,position.y*k.z*.8);l.y=.25*l.x*l.x/k.z;l=vec3(l.x*cos(x)-l.y*sin(x),l.x*sin(x)+l.y*cos(x),l.z);l=vec3(l.x*cos(y)+l.z*sin(y),l.y,-l.x*sin(y)+l.z*cos(y));gl_Position=projectionMatrix*viewMatrix*vec4(p+l,1.);c=cl*(1.+1.1*abs(sin(x+y)));}`,fragmentShader:GN+`varying vec2 q;varying vec3 c;void main(){float w=.92*sqrt(max(0.,1.-q.x*q.x))*(.75-.25*q.x);if(abs(q.y)>w*(.75+.4*vn(vec2(q.x*16.,q.y*2.))))discard;gl_FragColor=vec4(c*(.6+.6*vn(vec2(q.x*40.+abs(q.y)*8.,1.)))*(1.-.6*smoothstep(.10,.0,abs(q.y))),1.);}`}))
}
function motes(){
 const n=620,o=[],k=[];for(let i=0;i<n;i++){o.push(j(2.6),.04+1.5*rnd()**1.4,j(2.6),rnd()*6.28);k.push(.0012+.0022*rnd(),.3+rnd(),rnd()*6.28,rnd())}
 quads(n,{o:{d:o,s:4},k:{d:k,s:4}},new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:U.f,sun:{value:SUN}},vertexShader:`attribute vec4 o,k;uniform float t;uniform vec3 sun;varying vec2 q;varying float a;void main(){q=uv*2.-1.;vec3 p=o.xyz+.16*vec3(sin(t*.23*k.y+o.w),.5*sin(t*.31*k.y+k.z),cos(t*.19*k.y+o.w));p.x=mod(p.x+t*.035+2.6,5.2)-2.6;vec4 m=viewMatrix*vec4(p,1.);m.xy+=position.xy*k.x*2.;gl_Position=projectionMatrix*m;float f=pow(max(0.,dot(normalize(p-cameraPosition),sun)),4.);a=(.05+1.25*f)*(.5+.5*sin(t*2.*k.y+k.z*3.))*smoothstep(.2,.7,-m.z);}`,fragmentShader:`varying vec2 q;varying float a;void main(){float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.80,.52)*a*(1.-r),1.);}`}))
}
// ---------- image ----------
const FS=new T.Scene(),FC=new T.OrthographicCamera(-1,1,1,-1,0,1),fsq=new T.Mesh(new T.PlaneGeometry(2,2));fsq.frustumCulled=false;FS.add(fsq)
const sh=(u,f,o={})=>new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;\n'+f,...o})
let rt={},M={},size=[0,0]
function pipeline(){
 M.dof=sh({c:{value:null},d:{value:null},px:{value:V()},nf:{value:V()},l:{value:V()},w:{value:1}},`uniform sampler2D c,d;uniform vec3 px,nf,l;uniform float w;
 float z(vec2 p){float n=texture2D(d,p).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-n*(nf.y-nf.x));}
 float coc(float z){return clamp(l.y*(1./l.x-1./z),-l.z,l.z);}
 void main(){float z0=z(v),c0=coc(z0),a0=abs(c0);vec3 s=texture2D(c,v).rgb;float W=1.,near=0.;float R=max(a0,l.z*.55);
  for(int i=0;i<44;i++){float r=sqrt((float(i)+.5)/44.)*R,a=float(i)*2.39996;vec2 q=v+vec2(cos(a),sin(a))*r*px.xy;float zi=z(q),ci=coc(zi),k=smoothstep(r-1.,r+1.,abs(ci));if(ci>0.&&zi>z0)k=min(k,smoothstep(r-1.,r+1.,a0));vec3 t=texture2D(c,q).rgb;t=min(t,vec3(9.));k*=1.+.25*dot(t,vec3(.33));s+=t*k;W+=k;}
  gl_FragColor=vec4(s/W*w,1.);}`,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true})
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
 rt.s=mk(w,h,{samples:4,depthBuffer:true});rt.s.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);rt.a=mk(w,h,{type:T.FloatType});for(const[k,d]of[['q1',4],['q2',4],['r1',16],['r2',16]])rt[k]=mk(w/d,h/d)
}
const pass=(m,to)=>{fsq.material=m;R.setRenderTarget(to);R.render(FS,FC)},pv=V()
export function place(t,f){
 const s=[state(0,t),state(1,t)];birds.forEach((b,i)=>{b.pose(s[i],s[1-i].head)
  const o=contact[i*3];o.position.set(s[i].p.x,.0015,s[i].p.z);o.scale.set(.62,.42,1);o.rotation.z=s[i].yaw;o.material.opacity=.60*exp(-3.4*max(0,s[i].p.y-.2))
  s[i].feet.forEach((q,n)=>{const c=contact[i*3+1+n];c.position.set(q.p.x+.01*cos(s[i].yaw),.002,q.p.z);c.scale.set(.17,.13,1);c.material.opacity=.7*exp(-26*max(0,q.p.y-.012))})})
 const m=s[0].p.clone().add(s[1].p).multiplyScalar(.5).setY(.2);sun.target.position.copy(m);sun.position.copy(m).addScaledVector(SUN,5)
 U.t.value=t;U.f.value=f;let x=0;for(const e of world.events){const d=t-e.t;if(d>0&&d<3&&(e.type==='hit'||e.type==='launch'))x=max(x,e.power*exp(-d*1.1))}if(t>34)x=max(x,.95*Math.min(1,(t-34)*2)*exp(-max(0,t-38)*.25));U.x.value=x
 return s
}
// steps: list of {t,f,cam:fn} sub-frames averaged into one picture.
export function picture(subs,look){
 const [w,h]=size;R.setRenderTarget(rt.a);R.setClearColor(0,0);R.clear()
 for(const s of subs){place(s.t,s.f);const c=s.aim(cam);R.autoClear=true;R.setRenderTarget(rt.s);R.render(scene,cam)
  const u=M.dof.uniforms,D=max(.12,pv.copy(c.focus||V()).sub(cam.position).dot(cam.getWorldDirection(new T.Vector3())));u.c.value=rt.s.texture;u.d.value=rt.s.depthTexture;u.px.value.set(1/w,1/h,0);u.nf.value.set(cam.near,cam.far,0);u.l.value.set(D,(c.ap??.004)*h/(2*tan(cam.fov*PI/360)),h*.022);u.w.value=1/subs.length
  R.autoClear=false;pass(M.dof,rt.a);R.autoClear=true}
 const d=M.down.uniforms;d.c.value=rt.a.texture;d.px.value.set(1/w,1/h,0);d.th.value=1;pass(M.down,rt.q1)
 const bl=(a,b,k)=>{const u=M.blur.uniforms,W=a.width,H=a.height;for(let i=0;i<k;i++){u.c.value=a.texture;u.px.value.set(1/W,0,0);pass(M.blur,b);u.c.value=b.texture;u.px.value.set(0,1/H,0);pass(M.blur,a)}}
 bl(rt.q1,rt.q2,1);d.c.value=rt.q1.texture;d.px.value.set(2/w*2,2/h*2,0);d.th.value=0;pass(M.down,rt.r1);bl(rt.r1,rt.r2,2)
 const o=M.out.uniforms;o.c.value=rt.a.texture;o.b1.value=rt.q1.texture;o.b2.value=rt.r1.texture;o.f.value=look.f;o.fade.value=look.fade??1;o.asp.value=w/h
 pv.copy(cam.position).addScaledVector(SUN,20);const face=max(0,cam.getWorldDirection(new T.Vector3()).dot(SUN));pv.project(cam);o.sunp.value.set(pv.x*.5+.5,pv.y*.5+.5,face>.2?.40*sm(.35,.95,face):0);pass(M.out,null)
}
const sm=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export const canvasSize=()=>size
