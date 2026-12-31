import numpy as np, scipy.signal as s, subprocess as sp, glob, json, os, concurrent.futures as cf
from functools import lru_cache
R=48000
rng=np.random.default_rng(328);u=rng.uniform
N=lambda d:round(d*R)
T=lambda d:np.arange(N(d))/R
rms=lambda x:np.sqrt(np.mean(x*x)+1e-18)
pk=lambda x:np.max(abs(x))+1e-12
norm=lambda x:x/pk(x)
def filt(x,a,b=0):
 return s.sosfilt(s.butter(2,[a,b] if b else a,'bandpass' if b else 'highpass',fs=R,output='sos'),x,axis=0)
def band(d,a,b):
 x=filt(rng.normal(size=N(d)),a,b);return x/rms(x)
def speed(x,r):
 return np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x)
def add(z,x,t=0,g=1,p=0):
 i=N(t);n=min(len(z)-i,len(x))
 if n<=0:return
 y=x[:n]*g
 if z.ndim==2 and x.ndim==1:y=y[:,None]*np.sqrt([1-p,1+p])
 z[i:i+n]+=y
def mix(d,*args):
 z=T(d)*0
 for a in args:add(z,*a)
 return z
def fade(x,d=.025,start=.00045):
 n=min(len(x),N(d));x=x.copy();x[-n:]*=np.linspace(1,0,n).reshape((-1,)+(1,)*(x.ndim-1))**2
 n=min(len(x),N(start));x[:n]*=np.linspace(0,1,n).reshape((-1,)+(1,)*(x.ndim-1))
 return x
@lru_cache(None)
def read(k):
 f=glob.glob('raw/'+k+'*')[0]
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',f,'-ar',str(R),'-ac','1','-f','f32le','-']),'<f4').astype(float)
def clip(k,a,b,r=1,h=65,trim=True):
 x=norm(filt(speed(read(k)[N(a):N(b)],r),h))
 if trim:x=x[max(0,np.argmax(abs(x)>.115)-30):]
 return fade(x,min(.06,len(x)/R*.2))
def room(x,d=.3,w=.14):
 t=T(d);ir=band(d,150,5400)*np.exp(-7*t/d)*(t>.012);ir/=np.linalg.norm(ir)
 y=s.fftconvolve(x,ir)[:len(x)]
 return x+w*y
def wide(x,d=.36,w=.22):
 return np.stack([room(x,d,w),room(x,d,w)],1)
def tone(t,f,k=0):
 return np.sin(2*np.pi*f*(t+k*(1-np.exp(-t/.018))*.018))
def skin(f,d=.42,k=.55):
 t=T(d);z=t*0
 for j,r in enumerate([1,1.594,2.136,2.297,2.65,3.155,3.6,4.2,5.65,7.15]):
  z+=tone(t,f*r*u(.986,1.014),k)*np.exp(-t*(5+j*1.8)/d)*u(.76,1.16)/(1+j*.87)
 return norm(z)
thud=clip('24001827',0,.38);grit=clip('85709894',.065,.56)
def drum(i=0):
 a=rng.choice([[.005,.185],[.59,.79],[1.20,1.38],[1.805,1.99]]) if not i else rng.choice([[.326,.47],[.938,1.07],[1.535,1.69],[2.14,2.30]])
 return clip('61491750',*a,u(.55,.73) if not i else u(.94,1.22))
def dust(d=.22):
 t=T(d);z=band(d,480,6400)*.035
 for _ in range(int(d*310)):
  q=u(.002,.014);v=T(q);add(z,band(q,u(400,1500),u(2700,9800))*np.exp(-v*5/q),u(0,d),u(.01,.19))
 return norm(z*np.exp(-t*2/d))
def air(d=.24,wing=False):
 t=T(d);a=u(.28,.55);v=np.interp(t/d,[0,a,1],[0,1,0]);m=np.sin(v*1.57)**1.6
 z=(band(d,58,235)*.68+band(d,210,670)*.4+band(d,740,1900)*.18*m+band(d,2100,5800)*.05*m)*m
 if wing:
  for j in range(6):add(z,dust(.065),d*a*.58+j*.009,u(.22,.49))
  add(z,speed(thud,u(.58,.88)),d*a*.48,.52)
 return norm(z)
@lru_cache(None)
def claps():
 a=read('Slow')[N(7):N(19)];return a,s.find_peaks(abs(a),height=.36*pk(a),distance=3500)[0]
def hand():
 a,ids=claps();idx=rng.choice(ids)
 return norm(fade(speed(a[max(0,idx-100):idx+3400],u(.55,1.15)),.038))
def hit(f,d,body,snap,grain,low=0):
 t=T(d)
 z=mix(d,(skin(f,d*.71,u(.65,1.3)),0,body),(speed(thud,u(.6,1.36)),.001,.88),(hand(),0,snap),(hand(),u(.005,.015),snap*.52),(dust(d*.56),.009,grain),(skin(48,d,.65),.004,low))
 z+=band(d,125,590)*np.exp(-t*27)*.16+band(d,1450,10200)*np.exp(-t*145)*snap*.16
 return room(np.tanh(z*1.55),.28,.16)
M={};A={};jobs=[]
def emit(k,x,g,note,bpm=0,loop=False,st=False):
 if st and x.ndim==1:x=wide(x)
 if loop:
  x=filt(np.concatenate([x[-R:],x]),28)[R:]
  n=len(x);p=N(.12);x=np.concatenate([x[-p:],x,x[:p]])
 else:
  if k in ['hawk','storm','whirl','gale']:add(x,one('flap'),0,.36)
  y=abs(x) if x.ndim==1 else abs(x).max(1)
  x=x[max(0,np.argmax(y>.044*pk(y))-40):]
  x=filt(fade(x,min(.07,len(x)/R*.21)),36);x=fade(x,.015,.0002);x=np.pad(x,[(0,1440)]+[(0,0)]*(x.ndim-1))
 x=norm(x)
 m=M.setdefault(k,dict(files=[],gain=g,loop=loop,loopStart=.12 if loop else 0,loopEnd=.12+n/R if loop else 0,bpm=bpm,note=note))
 f=f'{k}-{len(m["files"])+1}.m4a';m['files'].append(f);A.setdefault(k,[]).append(x);jobs.append((k,f,x))
for k,c,f,d,b,h,q,l,g,note in [
 ('peck',4,257,.17,.32,1.23,.28,0,.49,'beak contact'),('wing',3,137,.31,.54,1.55,.83,0,.68,'wing contact'),('kick',4,96,.36,1,.96,.38,.19,.79,'ground kick or flurry'),('leap',3,76,.57,1.13,1.12,.62,.58,.96,'leaping kick or throw'),('charge',2,83,.46,.95,.59,.8,.4,.86,'shoulder contact'),('block',3,151,.23,.72,.25,.26,0,.53,'blocked contact'),('down',2,65,.88,1,.68,1,.59,.91,'body reaches dirt'),('counter',1,218,.28,.32,1.6,.44,0,.57,'layer on counter')]:
 for j in range(c):
  z=hit(f*u(.91,1.11),d,b,h,q,l)
  if k=='peck':add(z,drum(1),0,.78)
  if k=='block':z=filt(z,60,1450)
  if k in ('wing','charge'):add(z,air(.18,True),.007,.51)
  if k=='down':add(z,speed(grit,.61),.072,.98);add(z,hit(95,.26,.6,.4,.5),.146,.43)
  if k=='counter':add(z,skin(810,.22,.15),0,.52)
  emit(k,z,g,note)
def one(k,i=0):return A[k][i]
for k,c,d,g,note in [('flap',5,.21,.4,'single wing beat'),('whiff',4,.18,.33,'miss or swing'),('ruffle',2,.55,.24,'feather shake'),('step',5,.145,.205,'footfall'),('launch',2,.29,.46,'takeoff'),('land',3,.39,.59,'landing'),('water',2,.34,.32,'shallow splash'),('lock',2,.54,.5,'grapple begins')]:
 for j in range(c):
  z=T(d*u(.9,1.09))*0
  if k in ['flap','whiff','ruffle']:
   for i in range(4 if k=='ruffle' else 1):
    add(z,air(len(z)/R/(3 if k=='ruffle' else 1),k=='flap'),i*.113,u(.55,1))
    if k!='whiff':add(z,dust(.145),.018+i*.113,.56)
  else:
   add(z,speed(grit,u(.89,1.56)),0,.58)
   add(z,dust(d),.001,.42)
   add(z,speed(thud,u(1.1,1.8)),0,.67)
   if k=='launch':add(z,speed(grit[::-1],1.8),0,.89);add(z,air(.24,True),.04,.64)
   if k in ['land','lock']:add(z,hit(105,.31,.93,.36,.27),0,1.05)
   if k=='lock':
    for i in range(3):add(z,air(.17,True),.043+i*.115,.67)
   if k=='water':
    for i in range(96):
     t=T(u(.011,.054));f=u(580,4900);add(z,tone(t,f,-.26)*np.exp(-t*160),u(0,.48)**1.7,u(.035,.25))
    add(z,air(.16),0,.66)
  emit(k,z,g,note)
for a,b,c in [('Medium',2.9,5.34),('Small',2.655,4.25),('21707572',207.69,210.33)]:
 emit('crow',clip(a,b,c,1,320),.52,'entrance or victory, one index per bird')
for a,b,c,r in [('Hen_cluck',.17,.49,.9),('Hen_ann',.54,.785,.94),('Hen_ann',1.43,1.76,.82)]:
 emit('cluck',clip(a,b,c,r,280),.33,'alarm')
for a,b,c,r in [('Hen_cluck',1.34,1.95,1.15),('Hen_ann',4.32,4.93,1.18),('Hen_ann',5.04,5.54,.88)]:
 emit('squawk',clip(a,b,c,r,300),.42,'occasional hurt reaction')
def metal(f,d):
 t=T(d);z=t*0
 for i,r in enumerate([1,1.01,2.73,4.16,5.39,6.8,8.44,10.3]):
  z+=tone(t,f*r,.022)*np.exp(-t*(4+i)/d)/(1+i*.31)
 return norm(z)
def boom(d):
 t=T(d);return room(mix(d,(hit(77,.67,1,1,.52,.59),),(skin(49,d,1.65),0,.93),(band(d,42,186)*np.exp(-t*4/d),0,.29),(speed(thud,.48),.026,.76),(metal(179,d),.009,.28)),.84,.33)
def embers(d):
 z=T(d)*0
 for i in range(38):add(z,metal(u(580,1360)*(1+i/52),.32),i*d/60,u(.04,.22))
 return z
emit('super',mix(.4,(boom(.4),0,.63),(air(.44)[::-1],0,1.1),(embers(.51),0,.61)),.86,'start of super windup')
for k,d,g in [('hawk',1.1,.7),('whirl',1.05,.61),('storm',1,.58),('gale',.75,.65)]:
 z=air(d)*.58
 if k=='hawk':
  add(z,air(.48,True));add(z,air(.7)[::-1],.39,1.3);add(z,speed(air(.25),.59),.68,1.3)
 if k=='whirl':
  for i in range(5):add(z,air(.28,True),i*.195)
 if k=='storm':
  for i in range(6):add(z,speed(one('kick',i%4),1.34),.20+i*.11,.9)
 if k=='gale':
  for i,a in enumerate([0,.136,.219,.326,.395,.48,.54,.62]):add(z,one('land',i%3),a,.48+i*.085)
 emit(k,z,g,'active phase after windup')
emit('finishRise',mix(.6,(air(.46),),(embers(.38),0,.61),(speed(one('flap'),.55),0,.72)),.57,'start 600 ms before finishing impact, last 140 ms silent')
emit('finish',mix(2.21,(boom(2.21),),(one('leap'),0,.84),(speed(one('down'),.68),.114,.71)),1,'final contact, paired with finishRise')
emit('fury',mix(.88,(embers(.81),),(metal(440,.54),0,.29),(air(.44),0,.47)),.43,'meter full',st=True)
emit('slam',boom(2.14),.98,'title',st=True)
for i in range(2):
 z=air(u(.34,.47));v=np.linspace(-.72,.72,len(z))*(-1)**i
 emit('cut',np.stack([z*np.sqrt(1-v),z*np.sqrt(1+v)],1),.54,'screen transition')
for k,c,f,d,g,n in [('move',3,476,.108,.29,'navigate'),('confirm',1,259,.36,.53,'confirm'),('back',1,173,.24,.41,'cancel'),('locked',1,141,.48,.59,'select bird'),('round',1,102,.86,.77,'round card'),('fight',1,85,1.16,.92,'fight start'),('tick',1,714,.152,.34,'last seconds'),('count',1,93,.64,.69,'down count')]:
 for i in range(c):
  z=mix(d,(skin(f*u(.965,1.035),d,.14),0,.65),(drum(f>200),0,.86),(hand(),0,.36))
  if k in ['confirm','locked','fight','round']:add(z,metal(440 if k=='confirm' else 294,d*.76),.068,.37);add(z,drum(1),.068,.59)
  if k in ['round','fight','count']:add(z,boom(d),0,1.1)
  emit(k,z,g,n,st=True)
def group(d,mode):
 z=np.zeros((N(d),2))
 for i in range(10):
  a=u(0,38);add(z,clip('116752850',a,a+d*1.2,u(.89,1.12),125,False),0,.29,u(-.9,.9))
  if mode:
   a=u(8,14);add(z,clip('Slow',a,a+d*1.2,u(.81,1.16),180,False),0,.36,u(-1,1))
   for j in np.arange(0,d,1.16):
    add(z,clip('Ohhh',2.74,4.3,u(.75,1.31),135),j+u(0,.74),.16,u(-.95,.95))
 return z
def join(z,d):
 n=N(d);a=z[:n].copy();q=len(z)-n;v=np.linspace(0,np.pi/2,q)[:,None];a[:q]=a[:q]*np.sin(v)+z[n:]*np.cos(v);return a
for k,d,g in [('murmur',12,.15),('excited',10,.29)]:
 emit(k,join(group(d+1,k=='excited'),d),g,'ambient crowd crossfade',loop=True)
for i in range(2):
 z=np.zeros((N(1.9),2))
 for j in range(9):add(z,clip('Ohhh',.12,1.97,u(.85,1.23)+.06*i,130),u(0,.15) if j else 0,1,u(-.92,.92))
 emit('gasp',z,.42,'heavy contact reaction')
for k,d,g in [('cheer',2.2,.45),('cheer',2.75,.45),('roar',4.2,.65)]:
 z=group(d,True)
 for i in range(13):add(z,clip('Ohhh',2.68,4.22,u(.77,1.24),155),u(0,.32),.35,u(-.95,.95))
 emit(k,fade(z,.72),g,'victory' if k=='roar' else 'crowd surge')
def stroke(ch):
 lo=ch in 'Dd';f={'D':91,'d':119,'T':206,'k':308,'t':246,'K':345}[ch]*u(.963,1.035)
 d=.53 if lo else .253
 z=mix(d,(skin(f,d,.32 if lo else .16),0,.89 if lo else .44),(drum(not lo),0,.75),(hand(),.002,.17 if lo else .35),(skin(f*1.06,d*.61,.24),.006,.26))
 return norm(room(z,.26,.21))
def string(f,d):
 t=T(d);z=t*0
 for j in range(1,19):
  z+=np.sin(2*np.pi*f*j*(1+j*j*.000014)*t+u(0,6))*np.exp(-t*(2.4+.54*j)/d)*np.sin(j*1.04)/j**.84
 return norm(z)*np.minimum(1,t*180)
def score(k,bpm,bars,g):
 q=60/bpm/4;d=bars*16*q;n=N(d);z=np.zeros((n+N(5),2))
 for b in range(bars):
  pat={'menu':['D.....k.D..t..T.','D...t..d..T...k.','D.....k.D..t..T.','D..d..T...k.t.tk'],
       'fightLow':['D..k..d.T..kD.t.','D..t..D...TkD.k.','D..k..d.T..kD.t.','D..tD.k.T.d.T.kt'],
       'fightHigh':['D.tkT.DkT.tkD.Tk','D.ktT.Dk.dTkDtkT','D.tkT.DkT.tkD.Tk','DkT.DkT.DtTkTktk'],
       'heartbeat':['D..d....D..d....'] }[k]
  for i,ch in enumerate(pat[b%len(pat)]):
   if ch=='.':continue
   t=(b*16+i)*q+(i%2)*.009+(u(-.005,.005) if i else 0)
   v=(1 if ch.isupper() else .44)*u(.84,1.08)
   if k=='heartbeat':add(z,filt(stroke(ch),40,170),t,v);continue
   add(z,stroke(ch),t,v,-.14 if ch in 'Dd' else .31)
   if ch.isupper():add(z,speed(stroke(ch),.839),t+u(.009,.023),v*.55,-.48)
   if k=='fightHigh' and ch in 'TK':add(z,hand(),t+.017,.34,.58)
  if k!='heartbeat':
   for j,f in enumerate([73.42,110,146.83,77.78 if b%4==3 else 98]):
    if j>1 and k!='menu':continue
    add(z,string(f,4.3),b*16*q+j*q*2.5,.22 if k=='menu' else .111,(-1)**j*.43)
   if k=='menu' and b%2==1:
    for a,f in zip([0,6,9,12],[293.66,311.13,220,196] if b==3 else [220,293.66,261.63,220]):add(z,string(f,1.86),b*16*q+a*q,.22,.19)
 for j in range(2):z[:,j]=room(z[:,j],.71,.24)
 z[:len(z)-n]+=z[n:]
 emit(k,z[:n],g,'loop, sync both fight tracks at sample zero' if k.startswith('fight') else 'loop',bpm,True)
for a in [('menu',84,8,.39),('fightLow',135,8,.36),('fightHigh',135,8,.4),('heartbeat',60,2,.39)]:score(*a)
for k,d,freq in [('win',3.08,[146.83,220,293.66,349.23,440,587.33]),('defeat',2.56,[220,196,155.56,146.83])]:
 z=np.zeros((N(d),2))
 for j,f in enumerate(freq):
  a=([0,.21,.315,.53,.74,1.06] if k=='win' else [0,.36,.71,1.12])[j]
  add(z,string(f,2.2),a,.57,(-1)**j*.31);add(z,metal(f,1.65),a,.22)
  add(z,stroke('D' if j%2==0 else 'T'),a,.84)
 add(z,boom(1.91),a,.88);add(z,string(73.42,d),0,.35)
 emit(k,fade(z,.44),.73,'match result')
json.dump(M,open('manifest.json','w'),indent=2)
def enc(f,x,rate):
 sp.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac',str(1 if x.ndim==1 else 2),'-i','-','-c:a','aac_at' if len(x)<R*6 else 'aac','-b:a',str(rate)+'k',f],input=x.astype('<f4').tobytes(),check=True)
def loud(x):
 y=x.reshape(len(x),-1);p=np.mean(y*y,1);n=min(len(x),N(.063));c=np.cumsum(np.r_[0,p]);return np.sqrt(max(c[n:]-c[:-n])/n)
def export(job):
 k,f,x=job
 v=min(.735,.205/loud(x))
 path='out/'+f
 rate=96 if x.ndim==1 else 128
 enc(path,x*v,rate)
 if not M[k]['loop']:
  best=1
  for step in range(7):
   if step:
    y=x*v
    n=step*22
    y[:n]*=np.linspace(0,1,n).reshape((-1,)+(1,)*(x.ndim-1))
    enc(path,y,rate)
   dec=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',path,'-f','f32le','-']),'<f4').reshape(-1,x.ndim)
   dc=max(abs(dec.mean(0)))
   if dc<best:best=dc;data=open(path,'rb').read()
   if best<.00008:break
  open(path,'wb').write(data)
with cf.ThreadPoolExecutor(5) as pool:list(pool.map(export,jobs))

# Choose a common boundary in the duplicated handles, keeping all rhythms in phase.
cost=np.zeros(241)
for k,m in M.items():
 if not m['loop']:continue
 x=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i','out/'+m['files'][0],'-f','f32le','-']),'<f4').reshape(-1,2)
 i=N(.12)+np.arange(-120,121);j=i+N(m['loopEnd']-.12)
 cost+=np.max(abs(x[i]-x[j-1]),1)**2/rms(np.diff(x[:12000],axis=0))**2
shift=(np.argmin(cost)-120)/R
for m in M.values():
 if m['loop']:m['loopStart']+=shift;m['loopEnd']+=shift
json.dump(M,open('manifest.json','w'),indent=2)
