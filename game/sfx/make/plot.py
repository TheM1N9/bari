import matplotlib.pyplot as plt, subprocess,numpy as np
fig,axes=plt.subplots(3,3,figsize=(11,6))
for ax,k in zip(axes.flat,['recording','peck','wing','kick','leap','charge','block','down','counter']):
 f='raw/24001827.ogg' if k=='recording' else 'out/'+k+'-1.m4a'
 x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',f,'-ar','24000','-ac','1','-f','f32le','-']),'<f4')
 ax.specgram(x/abs(x).max(),Fs=24000,NFFT=256,noverlap=238,cmap='magma',vmin=-87,vmax=-29);ax.set_title(k);ax.set_xlim(0,.4);ax.set_ylim(0,10000)
plt.tight_layout();plt.savefig('spectra.png')
