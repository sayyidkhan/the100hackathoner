from pathlib import Path
from subprocess import run
import sys
import numpy as np
import wave
R=48000
def read(f,extra=[]):
 return np.frombuffer(run(['ffmpeg','-loglevel','error','-i',str(f),*extra,'-ar',str(R),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,'<f4')
def write(f,b):
 with wave.open(str(f),'wb') as w:
  w.setparams((1,2,R,0,'NONE','NONE'));w.writeframes((np.clip(b,-1,1)*32760).astype('<i2').tobytes())
a=read('../originals/Roger.mp3')
b=np.zeros(60*R)
def lay(x,i,j,t,dest=b,fade=.004,slow=1):
 q=x[round(i*R):round(j*R)].copy()
 if slow!=1:
  q=np.frombuffer(run(['ffmpeg','-v','error','-ar',str(R),'-ac','1','-f','f32le','-i','-','-af','atempo='+str(slow),'-f','f32le','-'],input=q.tobytes(),capture_output=True,check=True).stdout,'<f4').copy()
 n=int(fade*R);q[:n]*=np.linspace(0,1,n);q[-n:]*=np.linspace(1,0,n);k=int(t*R)
 dest[k:k+len(q)]+=q[:len(dest)-k]
clips=[(0,1.27,.23),(1.3,2.48,1.96),(2.52,5.5,4.07),(5.57,7.171,8.03),(7.171,8.45,10.04),(8.451,9.73,12.14),(9.85,11.11,14.09),(11.11,12.043,16.11),(12.043,13.7,18.15),(14.02,15.35,21.12),(15.42,16.34,23.38),(16.4,19.02,25.03),(19.32,20.42,27.68),(20.56,22.94,29.07),(23.02,26.8,32.02),(26.88,28.85,36.11),(28.96,30.85,39.1),(30.95,33.08,42.12),(33.09,34.35,44.79),(34.38,35.37,46.44),(35.43,37.74,48.22),(37.8,39.24,52.15),(39.31,40.58,54.64),(40.58,41.79,57.01),(41.82,42.394,58.22)]
for i,j,t in clips:lay(a,i,j,t,slow=.94 if j-i<3.5 else 1)
# Allow a beat before the final question and lift the end of the syllable.
tail=a[round(42.394*R):round(43.08*R)]
time=np.arange(len(tail))/R
sample=np.cumsum(np.interp(time,[0,.119,.30,.39],[1,1.025,1.18,1.19]))
lifted=np.interp(sample,np.arange(len(tail)),tail,right=0).astype('<f4')
lay(lifted,0,.58,59.08,slow=.88)
write('assets/voice.wav',b)
ref=Path.home()/'Downloads/snapgram.io_0ptsgmn7k3uq.mp4'
m=read(ref,['-t','19.3'])
song=b*0
for i,j,t in [(0,15.9,3.72),(10.766,14.8,14.486+5.134),(0,15.9,24.82),(10.766,12.8,35.586+5.134),(10.27,17.27,46.37),(0,7.25,52.8)]:
 lay(m,i,j,t,song,.028)
times=np.arange(len(b))/R
song*=np.interp(times,[0,3.7,4.2,13.8,14.1,20.4,22.3,22.96,24.75,25.1,35,41,41.94,46.36,46.7,48,51.5,52.75,53.2,56.8,58.6,59.96],[0,0,.28,.22,.137,.16,.20,0,0,.26,.22,.15,0,0,.30,.14,.15,0,.135,.20,.15,0])
write('assets/score.wav',song)
