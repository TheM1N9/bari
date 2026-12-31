import csv,json,os,subprocess,concurrent.futures
m=json.load(open('manifest.json'))
r=list(csv.DictReader(open('measurements.tsv'),delimiter='\t'))
assert len(r)==91 and len(os.listdir('out'))==90
def probe(a):
 p=subprocess.check_output(['ffprobe','-v','error','-select_streams','a','-show_entries','stream=codec_name,channels,sample_rate','-of','json',a['file']])
 x=json.loads(p)['streams'][0]
 assert x['codec_name']=='aac' and x['sample_rate']=='48000'
 return x['channels']
with concurrent.futures.ThreadPoolExecutor(4) as e:ch=list(e.map(probe,r))
for a,c in zip(r,ch):
 if a['file'].startswith('out/'):
  k=a['file'][4:].split('-')[0]
  assert c==(1 if list(m).index(k)<list(m).index('fury') else 2)
print('files, bytes, mono, stereo',len(r)-1,sum(int(x['bytes']) for x in r[:-1]),ch.count(1),ch.count(2)-1)
for k in ['dBTP','maxDC','attack_ms','tail_dBFS','seamDelta','seamSigma']:
 print(k,max((float(x[k]),x['file']) for x in r if k not in ('attack_ms','tail_dBFS') or float(x['seamDelta'])==0))
spread={}
for k,v in m.items():
 a=[float(x['rms63_dBFS']) for x in r if x['file'][4:] in v['files']]
 spread[k]=max(a)-min(a)
print('max dB spread',max(spread.values()),max(spread,key=spread.get))
