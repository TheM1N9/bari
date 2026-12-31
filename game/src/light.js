// Shared light: one low sun for surfaces, air and skin. Everything here patches three.js materials once.
import * as T from 'three'
import {V} from './solve.js'
export const SUN=V(-3.3,2.45,-2.6).normalize(),SHADOW={w:5.2,h:4.6,near:.5,far:10}
export const L={ck:{value:new T.Vector2()},t:{value:0},soft:{value:1},dapple:{value:1},sss:{value:1},zoom:{value:1}}
export const NOISE='float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n'
// Palm fronds overhead, as seen from the sun. The same gaps light the ground and the haze.
export const FROND='float ck_h(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}float ck_n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ck_h(i),ck_h(i+vec2(1,0)),f.x),mix(ck_h(i+vec2(0,1)),ck_h(i+vec2(1,1)),f.x),f.y);}float frond(vec2 p,float t){p.x+=.05*sin(t*.55+p.y*1.3)+.03*sin(t*1.3+p.x*2.);p=mat2(.88,.47,-.47,.88)*p;return ck_n(p*vec2(1.25,.8)+3.1)*.62+ck_n(p*vec2(4.6,1.5)+7.)*.38;}\n'
const src=T.ShaderChunk.shadowmap_pars_fragment,a=src.indexOf('float getShadow(')
// Penumbra grows with the gap between the thing casting the shadow and the surface receiving it.
T.ShaderChunk.shadowmap_pars_fragment=src.slice(0,a).replace('#ifdef USE_SHADOWMAP','#ifdef USE_SHADOWMAP\n uniform vec2 uCk;uniform float uCt,uSoft,uDap,uZm;\n'+FROND)+`
 float getShadow(sampler2D m,vec2 size,float k,float bias,float rad,vec4 sc){
  sc.xyz/=sc.w;vec2 lp=(sc.xy-.5)*vec2(${SHADOW.w.toFixed(1)},${SHADOW.h.toFixed(1)})/uZm+uCk;
  float sky=mix(1.,.60+.52*smoothstep(.36,.60,frond(lp,uCt)),uDap);
  vec3 ddx=dFdx(sc.xyz),ddy=dFdy(sc.xyz);
  if(sc.x<0.||sc.x>1.||sc.y<0.||sc.y>1.||sc.z>1.)return sky;
  float z=sc.z+bias,s=0.,an=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  #ifdef BARI_LITE
   for(int i=0;i<5;i++){float r=sqrt((float(i)+.5)/5.)*max(1.9/size.x,.00045*uZm),q=float(i)*2.4+an;s+=texture2DCompare(m,sc.xy+vec2(cos(q),sin(q))*r,z);}
   return s/5.*sky;
  #else
   // Follow the slope of the receiving surface so wide samples do not shade it by itself.
   float det=ddx.x*ddy.y-ddx.y*ddy.x;vec2 g=abs(det)<1e-12?vec2(0.):vec2(ddy.y*ddx.z-ddx.y*ddy.z,ddx.x*ddy.z-ddy.x*ddx.z)/det;g=clamp(g,-1.2,1.2);
   float bz=0.,bn=0.;for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.)*.0115*uZm,q=float(i)*2.4+an;vec2 o=vec2(cos(q),sin(q))*r;float d=unpackRGBAToDepth(texture2D(m,sc.xy+o));if(d<z+dot(g,o)-.0004){bz+=d;bn++;}}
   if(bn<.5)return sky;
   float gap=max(0.,z-bz/bn)*${(SHADOW.far-SHADOW.near).toFixed(1)},w=mix(1.2/size.x,max(1.2/size.x,clamp(gap*.0085,.0004,.0120)*uZm),uSoft);
   for(int i=0;i<22;i++){float r=sqrt((float(i)+.5)/22.)*w,q=float(i)*2.4+an;vec2 o=vec2(cos(q),sin(q))*r;s+=texture2DCompare(m,sc.xy+o,z+dot(g,o)-.0003);}
   return s/22.*sky;
  #endif
 }
 // How much sun survives the trip through whatever is between here and the light.
 float through(sampler2D m,vec4 sc,float reach){sc.xyz/=sc.w;float d=0.;for(int i=0;i<4;i++){float q=float(i)*1.57;d+=exp(-max(0.,sc.z-unpackRGBAToDepth(texture2D(m,sc.xy+vec2(cos(q),sin(q))*.0006*uZm))-.0002)*${(SHADOW.far-SHADOW.near).toFixed(1)}/reach);}return d*.25;}
#endif
`
let id=0
// lite: cheap shadows for feathers. sss: [reach in metres, strength, tint].
export function lit(m,{lite,sss}={}){
 const prev=m.onBeforeCompile,key='bari'+id++;m.defines={...(m.defines||{}),...(lite?{BARI_LITE:1}:{})}
 m.onBeforeCompile=(s,r)=>{prev.call(m,s,r);Object.assign(s.uniforms,{uCk:L.ck,uCt:L.t,uSoft:L.soft,uDap:L.dapple,uZm:L.zoom,uSss:L.sss})
  if(sss)s.fragmentShader='uniform float uSss;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHT_SHADOWS>0
   {vec3 l=directionalLights[0].direction;float th=through(directionalShadowMap[0],vDirectionalShadowCoord[0],${sss[0].toFixed(4)}),back=pow(clamp(dot(geometryViewDir,-normalize(l+normal*.25)),0.,1.),3.),wrap=clamp((-dot(normal,l)+.35)/1.35,0.,1.);
    reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(${sss[2].join(',')})*th*(back*1.6+wrap*.30)*${sss[1].toFixed(2)}*uSss;}
   #endif`)}
 m.customProgramCacheKey=()=>key;return m}
