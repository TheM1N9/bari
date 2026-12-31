p='plumage.js'
s=open(p).read().replace('const quill=', '''let pigment
export function plumageMap(tex){pigment=tex}
const quill=''')
s=s.replace("s.vertexShader='varying vec2 coord;","s.uniforms.pigment={value:pigment}\n s.vertexShader='attribute vec2 patch; varying vec2 albedo; varying vec2 coord;").replace("coord=uv;","coord=uv;albedo=patch;").replace("s.fragmentShader='varying vec2 coord;","s.fragmentShader='uniform sampler2D pigment; varying vec2 albedo; varying vec2 coord;")
s=s.replace('diffuseColor.rgb+=vec3(.10,.082,.065)*shaft;', '''diffuseColor.rgb+=vec3(.072,.05,.032)*shaft;
 if(albedo.y>0.){
   vec3 sampleColor=texture2D(pigment,albedo).rgb;
   float value=dot(sampleColor,vec3(.34,.55,.11));
   float luminance=dot(diffuseColor.rgb,vec3(.34,.55,.11));
   float variation=clamp((value+.013)/(luminance+.022),.42,2.1);
   diffuseColor.rgb=mix(diffuseColor.rgb*variation,sampleColor*.82,.51);
 }
 ''')
s=s.replace('function batch(parent){','function batch(parent,patchUV){')
s=s.replace("g.setIndex(indices);g.computeVertexNormals();surface(parent,g,quill)", """let map=[]
   for(let i=0;i<points.length;i+=3){
    let [u,v]=patchUV?patchUV(points[i],points[i+1],points[i+2],uv[i/3*2],uv[i/3*2+1]):[0,591]
    map.push(u/1050,1-v/591)
   }
   g.setAttribute('patch',new T.Float32BufferAttribute(map,2))
   g.setIndex(indices);g.computeVertexNormals();surface(parent,g,quill)""")
s=s.replace('let B=batch(body),N=batch(neck),D=batch(tail)', '''let B=batch(body,(x,y,z)=>i?[789-x*292,239-y*285]:[270+x*300,269-y*284]),
 N=batch(neck,(x,y,z)=>i?[701-x*464,224-y*265-x*45]:[397+x*460,231-y*302-x*15]),
 D=batch(tail,(x,y,z,c,t)=>i?[905+43*t+7*c,211-31*sin(t*P)+26*t+8*c]:[123-61*t+6*c,264-36*sin(t*P)+16*t+8*c])''')
s=s.replace('cover=batch(shoulder)','cover=batch(shoulder,(x,y,z)=>i?[770-x*422,225-y*357-x*96]:[316+x*408,240-y*357-x*77])')
s=s.replace('let thigh=batch(upper)','let thigh=batch(upper,(x,y,z)=>i?[813+y*97+x*110,270+y*315]:[243-y*371+x*140,306+y*286])')
s=s.replace('V(.025,-.029','V(.017,-.028').replace('-.17*lift','-.17*lift-.07*smooth(.30,.23,b.y)')
s=s.replace('1.14-lift*.14','1.062-lift*.15').replace('+.15*pull','+.15*pull')
s=s.replace('0x1e5859','0x337d82')
s=s.replace('s*.082),fan','s*.082),fan')
s=s.replace('-.052*q*t*t','-.032*q*t*t')
s=s.replace('shoulder.rotation.x=-s*lift*(.34+.99*beat)','shoulder.rotation.x=-s*lift*(.41+1.19*beat)').replace('shoulder.rotation.z=.24+lift*(.08+.23*beat)','shoulder.rotation.z=.24+lift*(-.34-.40*beat)')
s=s.replace('let lift=smooth(-.09,.11,age)','let lift=smooth(-.07,.095,age)')
s=s.replace('fan.scale.set(.60+.4*lift,.52+.48*lift,.05+lift*.95)','fan.scale.set(.55+.45*lift,.52+.48*lift,.05+lift*.95)')
s=s.replace('s*.047','s*.047')
open(p,'w').write(s)
p='lab.js'
s=open(p).read().replace('bird,V,group','bird,V,plumageMap,group').replace('az=.021,elv=.047','az=.04,elv=-.046')
s=s.replace('pano.offset.x=.49;pano.repeat.x=-3.72;pano.offset.x+=4','pano.offset.x=4.012;pano.repeat.x=-3.06;plumageMap(texture("ref",1,1))')
s=s.replace('vec4 texel=texture2D(map,vMapUv,1.07);','''vec2 dv=vec2(.00125,.00375);
  vec4 texel=texture2D(map,vMapUv,1.06)*.24;
  for(int i=0;i<8;i++){
   float a=float(i)*.7854;
   texel+=texture2D(map,vMapUv+dv*vec2(cos(a),sin(a)),1.24)*.095;
  }''')
s=s.replace('4.15,4.15,3.45','4.15,4.15,3.77').replace('0,1.42,0','0,1.539,0')
s=s.replace('0xffdda6,4.12),-3,3,-4','0xffdda6,4.8),-4,2.7,-4').replace('0xe9f1ff,0xffd4b9,1.12','0xe9f1ff,0xffd4b9,1.05')
s=s.replace('h=.248+(.337','h=.252+(.354').replace('1.38*sin(elv)','1.38*max(0,sin(elv))').replace('elv=.036','elv=-.046').replace('max(-.034','max(-.046')
s=s.replace('1.02)/(.477','1.018)/(.477')
s=s.replace('0xb0abb3','0xa19ea6')
s=s.replace('0x1d0b03','0x210e01')
open(p,'w').write(s)
