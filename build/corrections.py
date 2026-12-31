p='plumage.js'
s=open(p).read().replace('drop*t**2.9','drop*abs(t)**2.9').replace('let seed=72','let seed=72')
s=s.replace('const f=foot(b,s,t),tip=V((f.x-b.x)*b.s,f.y-b.y,(f.z-b.z)*b.s)','const f=foot(b,s,t),tip=V(f.x-b.x,f.y-b.y,f.z-b.z).applyAxisAngle(V(0,1,0),-p.rotation.y)')
s=s.replace('pad.rotation.z=f.pitch','pad.rotation.set(0,(i?P:0)-p.rotation.y-s*.1,f.pitch,"YXZ")')
s=s.replace('calf.oval(0x87572e,0,.072,0,.011,.086,.011)','calf.oval(0xa97839,0,.072,0,.009,.086,.009)').replace('t*.148,0,r,.005,r','t*.148,0,r,.006,r')
s=s.replace('let beat','let beat')
s=s.replace('D.bake()', '''// Saddle feather transition across the base of the tail.
 for(let s of [-1,1])for(let k=0;k<52;k++){
  let q=k/52,w=.074*rand(),l=.119+rand()*.072,dy=rand()*.017
  B.feather(q>.62?base:q>.12&&rand()<.55?mid:glow,t=>V(-.06-w-t*l,.074-.054*q+dy+.026*sin(t*P)-(.071+.045*q)*t*t,s*(.006+.07*q+.022*sin(t*P)+.018*t)),V(0,s*(.05+q),1-q),.010,.85)
 }
 B.bake();D.bake()''')
s=s.replace('for(let r=0;r<6;r++)for(let k=0;k<13;k++)','for(let r=0;r<7;r++)for(let k=0;k<13;k++)').replace('.34+r*.31+rand()*.08','.28+r*.29+rand()*.11').replace('.009+.045*sin(u)*sin(a)+.023*t','.013+.044*sin(u)*sin(a)+.023*t').replace('-.030*t,s*','-.034*t,s*')
s=s.replace('-.068,-.018,s*.013,.117,.061,.031,.23','-.068,-.018,s*.013,.109,.054,.028,.23')
s=s.replace('let a=2*P*(k+.5*(r%2)+.53*rand())/47','let a=2*P*(k+.5*(r%2)+.53*rand())/47')
s=s.replace('N.bake();face(head,i)','''for(let s of [-1,1])for(let k=0;k<65;k++){
  let a=rand()*1.75,start=.155+rand()*.048,L=.089+rand()*.117
  N.feather(rand()<.32?glow:mid,t=>{
   let r=.023+t*.072
   return V(start-t*L,r*cos(a)+.019*sin(t*P)-.042*t*t,s*r*sin(a))
  },V(0,-sin(a),s*cos(a)),.006,.93)
 }
 N.bake();face(head,i)''')
s=s.replace('tail.rotation.y=.08*sin(6*t+i)','tail.rotation.y=.08*sin(6*t+i);tail.scale.y=.82+.1*lift')
s=s.replace('let lift=smooth(-.09,.11,age)*(land<0?1:1-smooth(0,.24,land)),beat=stroke(age)','let lift=smooth(-.09,.11,age)*(land<0?1:1-smooth(0,.24,land)),beat=max(stroke(age),.15-smooth(.245,.51,b.y)*1.2)')
open(p,'w').write(s)
p='model.js'
s=open(p).read().replace('pitch=-.32*sin(PI*2*step)','pitch=-.29*sin(PI*2*step)*sin(step*PI)').replace('side*.057-.044*(1-fold)','side*(.077-.02*fold)-.044*(1-fold)').replace('z=b.z+s*side*.052','z=b.z+s*(side*.052+.006*(1-fold))').replace('pitch=-.68*(1-fold)+.53*fold*(1-extend)','pitch=-.68*smooth(0,.056,age)*(1-fold)+.53*fold*(1-extend)').replace('y=Math.max(0,b.y-.302+.184*fold-.161*extend)','y=Math.max(0,b.y-.279+(.079-speedAtLift(b))*(1-fold)+.161*fold*(1-extend))').replace('b.x=s*(-.596','b.rise=speed*(1-.06*i)*.04;b.x=s*(-.596').replace('speedAtLift(b)','b.rise')
s=s.replace('x=X+s*(side*.077','x=X+s*(side*.077')
open(p,'w').write(s)
p='lab.js'
s=open(p).read().replace('az=-.126,elv=.019','az=.095,elv=-.013').replace('texel.rgb*.93','texel.rgb*.91').replace('vMapUv,1.45','vMapUv,1.95').replace('pano.offset.x=.49','pano.offset.x=.34')
s=s.replace('0x958d88','0xa09c98').replace('diffuseColor.rgb*=.78+.54*smoothstep(.27,.57,texture2D(map,vMapUv*.19).r);','''diffuseColor.rgb*=.64+.8*smoothstep(.28,.51,texture2D(map,vMapUv*.19).r);
  float clouds=texture2D(map,vMapUv*.26+vec2(.07,.2)).r;
  diffuseColor.rgb*=.68+.51*smoothstep(.23,.49,clouds);''')
s=s.replace('d=min(distance,4.76)','d=min(distance,4.76)').replace('1.62+1.36*up','1.69+1.16*up')
s=s.replace('h=.265+(.26','h=.24+(.29')
s=s.replace('const d=min(distance,4.76)','''const d=min(distance,4.65)
 camera.fov=2*Math.atan(.240*distance/d)*180/pi;camera.updateProjectionMatrix()''')
open(p,'w').write(s)
