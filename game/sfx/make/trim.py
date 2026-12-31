# Recheck the selected short transients after lossy encoding.
import subprocess as sp,numpy as np,concurrent.futures as cf
def process(k):
 path='out/'+k+'.m4a';ch=2 if k.startswith('cut') else 1
 def decode(b):
  return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i','-','-f','f32le','-'],input=b),'<f4').reshape(-1,ch)
 b=open(path,'rb').read();x=decode(b).astype(float)
 def score(a):
  return max(abs(a.mean(0)))+int(np.argmax(abs(a).max(1)>.032*abs(a).max())>220)
 best=score(x);n=np.argmax(abs(x).max(1)>.06*abs(x).max());x=x[max(0,n-21):]
 win=np.sin(np.linspace(0,np.pi,len(x)-1440))**2
 win=np.pad(win,(0,1440))[:,None];win/=win.mean();x[:22]*=np.linspace(0,1,22)[:,None]
 y=x-x.mean(0)*win
 for i in range(9):
  tmp=path+'.tmp.m4a'
  sp.run(['ffmpeg','-y','-v','error','-f','f32le','-ar','48000','-ac',str(ch),'-i','-','-c:a','aac_at','-b:a','160k' if ch==2 else '128k',tmp],input=y.astype('<f4').tobytes(),check=True)
  data=open(tmp,'rb').read();a=decode(data);v=score(a)
  if v<best:best=v;b=data
  if best<.00006:break
  y-=win*a.mean(0)
 import os
 os.remove(tmp);open(path,'wb').write(b)
with cf.ThreadPoolExecutor(4) as pool:list(pool.map(process,'wing-1 leap-3 step-1 launch-1 launch-2 gale-1 cut-1 cut-2'.split()))
