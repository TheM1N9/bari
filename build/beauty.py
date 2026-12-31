p='plumage.js'
s=open(p).read().replace('const start=','const start=')
s=s.replace('let start=points.length/3,C=', 'let start=points.length/3,C=')
s=s.replace('const q=start+3*j','const q=start+3*j')
s=s.replace('  }\n }\n function bake(){','''  }
  // Separated barb tips follow the main vane, with breaks along its edges.
  if(steps>=7){
   for(let u=0;u<(steps>10?12:5);u++){
    const edgeSide=u%2?1:-1,frac=(.43+.54*rand()),cut=.08+.16*rand()
    let first=points.length/3,shade=.65+rand()*.73
    for(let k=0;k<3;k++){
     const j=k/2,t=frac+cut*j
     const pos=path(t),dir=path(t+.001).sub(path(t-.001)).normalize()
     const axis=typeof wide==='function'?wide(t):wide
     const normal=dir.clone().cross(axis).normalize(),side=normal.clone().cross(dir).normalize()
     const width=w*(.02+Math.pow(max(0,sin(P*(.14+.86*frac))),sharp))
     for(let edge of [-1,1]){
      const pt=pos.clone().addScaledVector(side,width*edgeSide*(.63+j*.46)+edge*(1.04-j)*.00046).addScaledVector(normal,width*.13)
      points.push(pt.x,pt.y,pt.z);cols.push(C.r*shade,C.g*shade,C.b*shade);uv.push(edgeSide*.87,min(t,1))
     }
     let a=first+2*k
     if(k)indices.push(a-2,a,a-1,a-1,a,a+1)
    }
   }
  }
 }
 function bake(){''')
s=s.replace('t=frac+cut*j','t=min(1.046,frac+cut*j)')
s=s.replace('0x141216:0x722811','0x181820:0x782212').replace('0x4d1910,.016,.007,.030*s,.014,.013','0x4d1910,.016,.007,.030*s,.012,.012').replace('0xe39836,.017,.007,.033*s,.0104,.0104','0xc37622,.017,.007,.033*s,.0088,.0088')
s=s.replace('let leg=i?0xc69e5a:0xd69a48','let leg=i?0xb68b4f:0xcb9049')
s=s.replace('let t=j/25,r=.012+.002','let t=j/25,r=.0125+.002').replace('calf.oval(leg,0,t*.145,0,r,.005,r,0,9)','calf.oval(leg,0,t*.145,0,r,.005,r,-.12*sin(j),10)')
s=s.replace('-.19-.14*duck','-.125-.11*duck')
s=s.replace('-.16*crouch','-.16*crouch')
s=s.replace('=.81,.90','=.81,.90').replace('tail.scale.set(.81,.90','tail.scale.set(.865,1.03')
s=s.replace('0x1e5859','0x237582').replace('0x337d82','0x216074')
s=s.replace('curl=.02+.07*rand()','curl=.009+.053*rand()').replace('H=.118-.089*q+rand()*.042','H=.134-.103*q+rand()*.051')
s=s.replace('l=.206+.193*sin(q*2.26)+rand()*.029','l=.211+.215*sin(q*2.26)+rand()*.029')
s=s.replace('.41+1.19*beat','.41+1.27*beat').replace('-.34-.40*beat','-.32-.515*beat')
s=s.replace('b.tilt+.12','b.tilt+.135').replace('+.16*duck','+.16*duck')
open(p,'w').write(s)
p='scene.py'
s=open(p).read().replace('scene.cycles.samples=12','scene.cycles.samples=22').replace("='AgX - Medium High Contrast'","='AgX - Medium High Contrast'").replace('(.38,.48,.65)','(.48,.57,.72)')
s=s.replace('bs.inputs[\'Roughness\'].default_value=.47','bs.inputs[\'Roughness\'].default_value=.55').replace("bs.inputs['Sheen Weight'].default_value=.085","bs.inputs['Sheen Weight'].default_value=.06")
s=s.replace('(.56,.54,.55,1)','(.39,.36,.36,1)').replace('scale.inputs[\'Scale\'].default_value=6','scale.inputs[\'Scale\'].default_value=5')
s=s.replace('9.4,3.13,(0,3.0,1.28)','8.5,2.85,(.74,3.0,1.15)').replace('default_value=1.08','default_value=.90').replace('aperture_fstop=4.2','aperture_fstop=2.9')
s=s.replace("(-4,3,2.8),5.7,.065","(-4,2,2.85),6.2,.047").replace('(1.6,-2,2),65,3,(.71,.83,1)','(1.6,-2,2),168,3,(.78,.89,1)').replace('(-1,1.5,1.5),160,1.2','(-1,1.5,1.5),92,1.35')
s=s.replace('1.08*up','.92*up').replace('scene.frame_set(40)','scene.frame_set(42)').replace('for frame in (40,80)','for frame in (42,80)').replace('(.095,-d,.16+.18*up)','(.135,-d,.17+.18*up)')
s=s.replace('750,1250,12000','1050,2900,12000').replace('(.1,.058,.025,1)','(.143,.077,.043,1)')
open(p,'w').write(s)
