import bpy as b, numpy as np, os, json, math, random
from mathutils import Vector,Quaternion
from math import pi,sin,cos
p=os.path.abspath
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine='CYCLES'
prefs=b.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='METAL'
prefs.get_devices()
for dev in prefs.devices: dev.use=dev.type=='METAL'
scene.cycles.device='GPU'
scene.cycles.samples=24
scene.cycles.use_denoising=True
scene.cycles.max_bounces=3
scene.render.resolution_x=1600
scene.render.resolution_y=900
scene.render.fps=60
scene.frame_start=1;scene.frame_end=193
scene.render.film_transparent=False
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=b.data.worlds.new('Morning sky')
scene.world.color=(.48,.57,.72)
def mat(name):
 m=b.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes;L=m.node_tree.links.new
 bs=n.get('Principled BSDF')
 bs.inputs['Roughness'].default_value=.53
 return m,n.new,L,bs
def load(m,name):
 t=m('ShaderNodeTexImage');t.image=b.data.images.load(p('../art/'+name+'.jpg'),check_existing=True);return t
def bump(new,L,bs,source,scale,strength):
 bm=new('ShaderNodeBump');bm.inputs['Distance'].default_value=scale;bm.inputs['Strength'].default_value=strength
 L(source,bm.inputs['Height']);L(bm.outputs[0],bs.inputs['Normal'])
def meshmat(kind):
 m,new,L,bs=mat(kind)
 C=new('ShaderNodeVertexColor');C.layer_name='Pigment'
 color=C.outputs[0]
 if kind=='Plumage':
  tex=load(new,'ref')
  uv=new('ShaderNodeUVMap');uv.uv_map='Pigment map';L(uv.outputs[0],tex.inputs[0])
  mix=new('ShaderNodeMixRGB');mix.inputs[0].default_value=.59
  L(color,mix.inputs[1]);L(tex.outputs[0],mix.inputs[2]);color=mix.outputs[0]
 if kind!='Skin':
  bs.inputs['Roughness'].default_value=.55
  bs.inputs['Sheen Weight'].default_value=.06
  uv=new('ShaderNodeUVMap');uv.uv_map='Vane'
  sep=new('ShaderNodeSeparateXYZ');L(uv.outputs[0],sep.inputs[0])
  def mathop(op,a,c=0):
   v=new('ShaderNodeMath');v.operation=op;L(a,v.inputs[0])
   if isinstance(c,float) or isinstance(c,int):v.inputs[1].default_value=c
   else:L(c,v.inputs[1])
   return v.outputs[0]
  shaft=mathop('ABSOLUTE',sep.outputs[0])
  angle=mathop('SUBTRACT',sep.outputs[1],mathop('MULTIPLY',shaft,.16))
  ribs=mathop('SINE',mathop('MULTIPLY',angle,392))
  height=mathop('ADD',mathop('MULTIPLY',ribs,.10),mathop('LESS_THAN',shaft,.053))
  bump(new,L,bs,height,.00015,.22)
  tint=new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY';tint.inputs[0].default_value=1
  L(color,tint.inputs[1]);L(mathop('ADD',mathop('MULTIPLY',height,.46),mathop('ADD',mathop('MULTIPLY',sep.outputs[1],.66),.64)),tint.inputs[2]);color=tint.outputs[0]
 else:
  grain=new('ShaderNodeTexNoise');grain.inputs['Scale'].default_value=150
  bump(new,L,bs,grain.outputs[0],.0008,.5)
 L(color,bs.inputs[0])
 return m
mats=[meshmat(k) for k in ('Skin','Plumage','Primaries')]
def link(name,data,collection=None):
 o=b.data.objects.new(name,data);(collection or scene.collection).objects.link(o);return o
root=link('Arena coordinates',None);root.rotation_euler.x=pi/2
root.empty_display_size=.05
collections={}
for name in ['Dega','Kaki Nemali']:
 collections[name]=b.data.collections.new(name);scene.collection.children.link(collections[name])
objects={}
for item in json.load(open('data/scene.json')):
 i=item['id'];name=item['bird']
 def read(k,fmt='f'):return np.fromfile('data/'+str(i)+k,dtype=fmt)
 me=None;label='Joint'
 if item['mesh']:
  verts=read('position').reshape(-1,3);tris=read('tris','i').reshape(-1,3)
  label='Feathers' if item['feathers'] else 'Anatomy'
  me=b.data.meshes.new(label)
  me.from_pydata(verts.tolist(),[],tris.tolist());me.update()
  me.polygons.foreach_set('use_smooth',np.ones(len(tris),dtype=bool))
  cols=me.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
  colors=np.ones((len(verts),4),dtype='f');colors[:,:3]=read('color').reshape(-1,3)
  cols.data.foreach_set('color',colors.ravel())
  slot=0
  if item['feathers']:
   patch=read('plumeUV').reshape(-1,2)
   for u,a in [('Vane',read('uv').reshape(-1,2)),('Pigment map',patch)]:
    uv=me.uv_layers.new(name=u)
    uv.data.foreach_set('uv',a[tris.reshape(-1)].ravel())
   slot=1 if patch.max()>0 else 2
  me.materials.append(mats[slot])
 o=objects[i]=link(name+' · '+label,me,collections[name]);o.parent=objects.get(item['parent'],root)
 if not me:
  o.empty_display_size=.025;o.rotation_mode='QUATERNION'
  previous=None
  for f,key in enumerate(item['keys'],1):
   o.location=key[:3];q=Quaternion(key[3:7])
   if previous and previous.dot(q)<0:q.negate()
   o.rotation_quaternion=q;previous=q;o.scale=key[7:]
   for attr in ['location','rotation_quaternion','scale']:o.keyframe_insert(data_path=attr,frame=f)
def plane(name,w,h,xyz,m):
 b.ops.mesh.primitive_plane_add(size=1,location=xyz)
 o=b.context.object;o.name=name;o.scale=(w,h,1);o.data.materials.append(m)
 return o
ground,N,L,bs=mat('Paddy loam')
tex=load(N,'soil');uv=N('ShaderNodeTexCoord');scale=N('ShaderNodeVectorMath');scale.operation='SCALE';scale.inputs['Scale'].default_value=5
L(uv.outputs['UV'],scale.inputs[0]);L(scale.outputs[0],tex.inputs[0])
mul=N('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1;mul.inputs[2].default_value=(.39,.36,.36,1)
L(tex.outputs[0],mul.inputs[1]);L(mul.outputs[0],bs.inputs[0]);bs.inputs['Roughness'].default_value=.97
bump(N,L,bs,tex.outputs[0],.007,.6)
plane('Hardpan',10,10,(0,0,0),ground)
back,N,L,bs=mat('West Godavari · crowd')
tex=load(N,'crowd')
e=N('ShaderNodeEmission');e.inputs[1].default_value=.90;L(tex.outputs[0],e.inputs[0]);L(e.outputs[0],back.node_tree.nodes['Material Output'].inputs[0])
o=plane('Ringside panorama',8.5,2.85,(.74,3.0,1.15),back)
o.rotation_euler.x=pi/2;o.visible_shadow=False;o.visible_diffuse=False;o.visible_glossy=False
random.seed(72)
for j in range(3):
 m,_,_,bs=mat(['Rice straw','Gravel','Lime'][j])
 bs.inputs[0].default_value=[(.44,.24,.078,1),(.143,.077,.043,1),(.83,.75,.61,1)][j]
 verts=[];faces=[]
 for k in range([1050,2900,12000][j]):
  x,y=random.uniform(-2,2),random.uniform(-1.8,2)
  if j==2:
   a=random.random()*2*pi;r=random.gauss(1.23,.009);x=r*cos(a);y=r*sin(a)
  a=random.random()*2*pi;r=[.0016,.004,.0033][j]*random.uniform(.3,1.6);length=r*(10 if j==0 else 1.5)
  f=len(verts)
  for u,v,z in [(-1,0,0),(1,0,0),(0,-1,0),(0,1,0),(0,0,1)]:
   verts.append((x+u*length*cos(a)-v*r*sin(a),y+u*length*sin(a)+v*r*cos(a),.00015+r*z))
  for a1,a2 in [(0,2),(2,1),(1,3),(3,0)]:faces.append((f+a1,f+a2,f+4))
 me=b.data.meshes.new(m.name);me.from_pydata(verts,[],faces);me.materials.append(m);link(m.name,me)
def point(o,target):
 o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,xyz,energy,size,color,kind='AREA'):
 l=b.data.lights.new(name,kind);l.energy=energy;l.color=color
 if kind=='AREA':l.shape='DISK';l.size=size
 else:l.angle=size
 o=link(name,l);o.location=xyz;point(o,(0,0,.2))
light('Sun through palms',(-4,2,2.85),6.2,.047,(1,.77,.52),'SUN')
light('Cool bounce',(1.6,-2,2),168,3,(.78,.89,1))
light('Rim',(-1,1.5,1.5),92,1.35,(1,.78,.54))
cam=b.data.cameras.new('Ringside 55mm');scene.camera=c=link('Ringside camera',cam)
cam.lens=55;cam.dof.use_dof=True;cam.dof.aperture_fstop=2.9
for f in [1,18,36,54,64,70,80,88,98,106,115,130,158,193]:
 t=(f-1)/60
 def smooth(a,z):
  u=max(0,min(1,(t-a)/(z-a)));return u*u*(3-2*u)
 up=smooth(.96,1.42)*(1-smooth(1.52,2.02))
 d=3.26-.52*smooth(0,.72)+.92*up+.39*smooth(1.8,2.45)
 c.location=(.135,-d,.17+.18*up)
 point(c,(0,0,.282+.34*up));cam.dof.focus_distance=d
 c.keyframe_insert(data_path='location',frame=f);c.keyframe_insert(data_path='rotation_euler',frame=f);cam.keyframe_insert(data_path='dof.focus_distance',frame=f)
for n,f in [('Approach',1),('Face-off',40),('Push',69),('Contact',80),('Landing',104),('Settle',156)]:scene.timeline_markers.new(n,frame=f)
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':
  area.spaces.active.region_3d.view_perspective='CAMERA'
  area.spaces.active.overlay.show_overlays=False
  area.spaces.active.shading.color_type='VERTEX'
scene.frame_set(42);b.ops.file.pack_all();scene.render.filepath='//renders/'
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=p('../BARI.blend'),compress=True)
for frame in (42,80):
 scene.frame_set(frame);scene.render.filepath=p('../renders/shot-%s.png'%frame);b.ops.render.render(write_still=True)
