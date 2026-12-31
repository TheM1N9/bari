p='plumage.js'
s=open(p).read().replace('roughness:.44,metalness:.14','roughness:.56,metalness:.10').replace('.67+rand()*.53','.52+rand()*.92').replace('width*.29','width*.44').replace('(.44+.65*smoothstep(.01,.84,y))','(.33+.99*smoothstep(.1,.95,y))').replace('-.34*x*x*x','-.55*x*x*x').replace('vec3(.075,.061,.04)','vec3(.10,.082,.065)')
s=s.replace('-.017,.001,0,.058,.039,.036','-.01,.001,0,.048,.036,.035')
s=s.replace('let leg=i?0xb68b52:0xd59243','let leg=i?0xcaa266:0xe9a654').replace('V(.023,-.018','V(.049,-.031').replace('max(.00016,.152**2','max(.00016,.158**2')
s=s.replace('0x171b21:0x391d14','0x212430:0x492519').replace('0x20252e:0x813513','0x253045:0x963719').replace('0x20232c:0xc25111','0x222c3a:0xbf490d').replace('0x263343:0xff9225','0x35404e:0xff8b15')
s=s.replace(',.194,.107,.1',',.192,.094,.088').replace('let l=u+t*q,f=sin(l)*(.99+.11*t)','let l=u+t*q,f=sin(l)*(.99+.17*t)*(.88+.19*cos(l))').replace("f*.111*cos(a)-.018*t*t","f*.113*cos(a)-.014*t*t+.031*cos(l)")
s=s.replace('N.oval(mid,.07,0,0,.121,.064,.06','N.oval(mid,.07,0,0,.113,.051,.051').replace('N.oval(mid,.14,0,0,.078,.047,.046)','N.oval(mid,.14,0,0,.063,.038,.037)')
s=s.replace('r<7;r++)for(let k=0;k<38;k++','r<9;r++)for(let k=0;k<47;k++').replace('+.28*rand())/38,x=.195-.022*r+rand()*.008,len=.067+.012*r+.018*rand()','+.53*rand())/47,x=.192-.018*r+rand()*.014,len=.069+.008*r+.044*rand()').replace('let rad=.031+.0056*r+.017*t+.010*t*t*(.5+cos(a))','let rad=.023+.004*r+.028*t+.016*t*t*(.55+cos(a))').replace('-.012*t*t+.004*sin(t*P)','-.016*t*t+.006*sin(t*P)').replace('.006+r*.00096,.86,7','.006+r*.00062,1.02,8')
s=s.replace('const q=k/22,L=.308-.128*q+rand()*.04,H=.157-.092*q+rand()*.033','const q=k/22,L=.29-.135*q+rand()*.061,H=.118-.089*q+rand()*.042,drop=.066+.151*rand()-.044*q,curl=.02+.07*rand()')
s=s.replace('(-L*(1.32*t-.33*t*t),H*sin(P*t*1.16)-(.10+.02*q)*t*t,s*(.009+.063*q+.034*sin(P*t)*q)),V(0,s,.35),.009+.011*rand(),.69,17','(-L*sin(1.59*t)+curl*t**5,H*sin(P*t*1.03)-drop*t**2.9,s*(.009+.061*q+.021*sin(P*t)*q+.006*sin(6*t))),t=>V(-s*t,s*(1-t),.31),.011+.012*rand(),.65,19')
s=s.replace('0x15373b,0x162034,0x11171b','0x1e5859,0x20344a,0x11171b')
s=s.replace('-.068,-.018,s*.013,.128,.072,.035,.19','-.068,-.018,s*.013,.117,.061,.031,.23')
s=s.replace('-.039*t,s*(.014+.041*sin(u)*sin(a)+.011*t)','-.030*t,s*(.009+.045*sin(u)*sin(a)+.023*t)').replace('q>.64?base:back','q>.64?base:back')
s=s.replace('a=.08+1.76*q,l=.212+.192*sin(q*1.94)','a=.05+1.58*q,l=.206+.193*sin(q*2.26)+rand()*.029').replace('-.064*t*t,-.022-.018*t-.037*q*t*t','-.092*t*t,-.012-.023*t-.052*q*t*t').replace('.031,.48,10','.033,.32,12')
s=s.replace('body.rotation.z=b.tilt+.05','body.rotation.z=b.tilt+.07').replace('root.rotation.y=i?P:0','root.rotation.y=(i?P:0)+(.05+i*.12)*cos(3*t+i)*(.95-lift)').replace('let angle=.37+.21*i-.32*duck','let angle=.26+.15*i-.21*duck').replace('pull*.94','pull*1.03')
s=s.replace('head.rotation.z=-angle-.09-.11*duck','head.rotation.z=-angle-.19-.14*duck')
s=s.replace('tail.rotation.z=-.46*b.tilt+.034*sin(8*t+i)','tail.rotation.z=-.85*b.tilt+.036*sin(8*t+i)-.061-.11*lift')
open(p,'w').write(s)
p='model.js'
s=open(p).read().replace('side*.051','side*.077').replace('side*.031','side*.057').replace('+.006*sin(4*PI*advance)','+.008*sin(4*PI*advance)')
s=s.replace('lead?.125:.42','lead?.10:.405').replace('lead?.405:.12','lead?.40:.10')
open(p,'w').write(s)
p='lab.js'
s=open(p).read().replace('az=.065,elv=.039','az=-.126,elv=.019').replace('pano.offset.x=.48','pano.offset.x=.54').replace('pano.offset.x=.54','pano.offset.x=.49;pano.repeat.x=-4;pano.offset.x+=4').replace('vMapUv,2.6','vMapUv,1.45').replace('texel.rgb*.84','texel.rgb*.93')
s=s.replace('color:0xb6a7a1','color:0x958d88').replace('bumpScale:.003','bumpScale:.013').replace('.78+1.7*c','.51+2.2*c').replace('diffuseColor.rgb*=1.-.23*smoothstep(2.3,5.,dist);','''diffuseColor.rgb*=1.-.45*smoothstep(1.25,5.,dist);
  diffuseColor.rgb*=.78+.54*smoothstep(.27,.57,texture2D(map,vMapUv*.19).r);''')
s=s.replace('const cv=document', '''// Broken rice straw and small stones catch the low sun.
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
 const cv=document''')
s=s.replace('0xffdaaa,3.35','0xffdaaa,3.15').replace('0xcbdeff,1.35','0xc3dbff,1.77').replace('0xffe3ac,2.6','0xffe3ac,2.0')
open(p,'w').write(s)
