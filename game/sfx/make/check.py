import numpy as np, scipy.signal as s, subprocess as sp, json,os,concurrent.futures as cf
R=48000;N=lambda d:round(R*d)
db=lambda x:20*np.log10(max(1e-12,x))
M=json.load(open('manifest.json'));A={}
def decode(f):
 x=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(R),'-f','f32le','-']),'<f4').reshape(-1,2).astype(float)
 if f.startswith('out/') and f.split('/')[1].split('-')[0] in 'peck wing kick leap charge block down counter flap whiff ruffle step launch land water lock crow cluck squawk super hawk whirl storm gale finishRise finish'.split():x*=2**.5
 return x
def check(job):
 k,f=job;x=decode(f);m=M.get(k,{})
 peak=db(abs(s.resample_poly(x,4,1,axis=0)).max());dc=abs(x.mean(0)).max()
 y=abs(x).max(1);attack=np.argmax(y>.032*y.max())/48
 tail=db(y[-480:].max());seam=0;step=0
 if m.get('loop'):
  i=N(m['loopStart']);j=N(m['loopEnd']);step=abs(x[i]-x[j-1]).max();seam=step/np.sqrt(np.mean(np.diff(np.r_[x[i:i+4800],x[j-4800:j]],axis=0)**2))
  x=x[i:j]
 c=np.cumsum(np.r_[0,np.mean(x*x,1)]);n=min(len(x),N(.063));v=db(np.sqrt(max(c[n:]-c[:-n])/n))
 return x,[f,os.stat(f).st_size,len(x)/R,peak,dc,attack,tail,v,step,seam]
jobs=[(k,'out/'+f) for k,m in M.items() for f in m['files']]
with cf.ThreadPoolExecutor(4) as pool:res=list(pool.map(check,jobs))
for (k,f),(x,row) in zip(jobs,res):A.setdefault(k,[]).append(x)
z=np.zeros((N(55),2))
def play(a,k,i=0,p=0,v=1,d=None):
 x=A[k][i];n=min(N(d) if d else len(x),len(x),len(z)-N(a));x=x[:n]*M[k]['gain']*v*np.sqrt([1-p,1+p])
 if d:
  l=min(n,N(.19));x[-l:]*=np.linspace(1,0,l)[:,None]
 z[N(a):N(a)+n]+=x
for t,k in [(0,'peck'),(.39,'wing'),(.87,'kick'),(1.39,'leap'),(2.04,'charge'),(2.61,'block'),(3,'down'),(3.85,'counter'),(4.27,'flap'),(4.57,'whiff'),(4.9,'ruffle'),(5.56,'step'),(5.83,'launch'),(6.2,'land'),(6.65,'water'),(7.1,'lock'),(7.68,'crow'),(10.27,'cluck'),(10.61,'squawk'),(11.25,'super'),(11.67,'hawk'),(12.9,'whirl'),(14.1,'storm'),(15.28,'gale'),(16.2,'finishRise'),(16.8,'finish'),(18.49,'fury'),(19.25,'slam'),(20.54,'cut'),(21,'move'),(21.24,'confirm'),(21.7,'back'),(22.13,'locked'),(22.73,'round'),(23.56,'fight'),(24.8,'win'),(27.58,'defeat'),(29.93,'tick'),(30.28,'count'),(31.1,'gasp'),(32.36,'cheer'),(33.97,'roar')]:play(t,k)
for a,k,d in [(30.9,'murmur',1.55),(32.1,'excited',2),(34.6,'menu',2.3),(36.9,'fightLow',1),(37.9,'fightHigh',1),(38.9,'heartbeat',1.1),(40,'murmur',12),(40,'fightLow',6.97),(47.11,'fightHigh',5.21),(46.6,'excited',5.7)]:play(a,k,d=d)
for a,k,i,p in [(0,'fight',0,0),(.53,'step',2,-.6),(.76,'step',4,.6),(1,'whiff',2,-.4),(1.12,'peck',1,.28),(1.33,'cluck',1,.29),(1.71,'wing',2,-.32),(2.33,'block',2,.32),(2.77,'launch',1,.41),(2.95,'flap',4,.38),(3.19,'kick',3,-.22),(3.28,'squawk',1,-.3),(3.54,'land',1,.37),(4.14,'lock',0,0),(4.91,'charge',1,.3),(5.04,'gasp',1,0),(5.83,'fury',0,0),(6.71,'super',0,-.23),(7.11,'storm',0,-.25),(7.31,'kick',1,.25),(7.64,'kick',2,.23),(7.86,'leap',2,.26),(8.14,'down',1,.48),(8.23,'cheer',0,0),(9,'count',0,0),(10,'count',0,0),(10.62,'flap',1,.4),(11.08,'finishRise',0,0),(11.68,'finish',0,0),(11.89,'roar',0,0),(12.19,'win',0,0),(12.68,'crow',1,-.3)]:play(40+a,k,i,p)
z[-N(.36):]*=np.linspace(1,0,N(.36))[:,None]**2
sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(R),'-i','-','-c:a','aac','-b:a','192k','preview.m4a'],input=(.76*np.tanh(z*1.42)).astype('<f4').tobytes(),check=True)
rows=[r for x,r in res]+[check(('','preview.m4a'))[1]]
with open('measurements.tsv','w') as f:
 print('file bytes seconds dBTP maxDC attack_ms tail_dBFS rms63_dBFS seamDelta seamSigma'.replace(' ','\t'),file=f)
 for row in rows:print(*[round(x,7) if isinstance(x,float) else x for x in row],sep='\t',file=f)
print(len(jobs),sum(r[1] for r in rows[:-1]))
for r in rows:
 if r[3]>-1 or r[4]>.00015 or (not r[8] and r[5]>5) or (not r[8] and r[6]>-65) or r[9]>3:print(r)
for k,m in M.items():
 v=[r[7] for r in rows if r[0][4:] in m['files']]
 if np.ptp(v)>2:print(k,np.ptp(v))
