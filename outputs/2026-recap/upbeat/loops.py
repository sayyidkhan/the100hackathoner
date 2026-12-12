import sys,subprocess,wave,numpy as np,functools,pathlib
files={f.stem:f for f in pathlib.Path('/Library/Audio/Apple Loops/Apple').glob('*/*.caf')}
R=48000
def save(file,x):
 with wave.open(file,'wb') as w:
  w.setparams((2,2,R,0,'NONE','NONE'));w.writeframes((np.clip(x,-.99,.99)*32767).astype('<i2').tobytes())
@functools.lru_cache(None)
def take(name):
 p=files[name];f=subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-ac','2','-ar',str(R),'-f','f32le','-'])
 x=np.frombuffer(f,dtype='<f4').reshape((-1,2))
 info=subprocess.check_output(['/usr/bin/afinfo',str(p)]).decode()
 length=float(info.split('estimated duration:')[1].split()[0]);n=round(length*R)
 offset=round(2112*R/44100) if len(x)>n+1900 else 0
 x=x[offset:offset+n]
 return x/max(.00001,np.std(x)),length
