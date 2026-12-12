"""One More, Can? 120 bpm, 30 bars. Original instrumental for the photo edit."""
import wave,numpy as np
from pathlib import Path
from scipy.signal import butter,sosfilt,fftconvolve
from functools import lru_cache
R=48000
rng=np.random.default_rng(87)
out=np.zeros((R*60,2))
band=out.copy()
path=Path('/Library/Application Support/GarageBand/Instrument Library/Sampler/Sampler Files/String Ensemble')
samples={43:'08n7',45:'10n7',48:'13n7',51:'16n7',54:'19n7',57:'22n7',60:'25n7',63:'28n7',66:'31n7',69:'34f7',70:'35n7',73:'19m2',79:'25m2'}
def clock(d):return np.arange(round(d*R))/R
def hz(n):return 440*2**((n-69)/12)
def place(t,x,a,p=0,track=band):
 k=round(t*R);n=min(len(x),len(track)-k)
 if n>0:track[k:k+n]+=x[:n,None]*a*np.sqrt([1-p,1+p])
def filt(x,f,kind='lowpass'):return sosfilt(butter(2,f,kind,fs=R,output='sos'),x)
@lru_cache(None)
def section(n):
 base=min(samples,key=lambda x:abs(n-x))
 w=wave.open(str(next(path.glob(samples[base]+'*.wav'))))
 y=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,w.getnchannels()).mean(axis=1)
 q=np.interp(clock(3.2)*w.getframerate()*hz(n)/hz(base),np.arange(len(y)),y)
 return q/np.std(q)
def bow(t,n,v,d=2.3,p=0,att=.42):
 x=clock(d);a=np.interp(x,[0,att,d-min(.55,d*.42),d],[0,.8,1,0])
 place(t,section(n)[:len(a)]*a,v,p)
@lru_cache(None)
def piano(n):
 x=clock(3);f=hz(n);z=x*2*np.pi*f
 y=sum(a*np.sin(z*i*(1+.00009*i*i))*np.exp(-x*(1.42+.56*i)) for i,a in enumerate([0,1,.48,.21,.10,.035,.037,.019]))
 y+=.37*np.sin(z*1.0018)*np.exp(-x*1.84)+.33*np.sin(z*.9988)*np.exp(-x*2.25)
 y+=filt(rng.normal(0,1,len(y)),2200)*.25*np.exp(-49*x)
 return y*(1-np.exp(-x*270))*np.minimum(1,(3-x)*20)
def key(t,n,v,p=0):place(t,piano(n),v,p)
def drum(t,v=1):
 x=clock(.47);place(t,np.sin(2*np.pi*(49*x+2.2*(1-np.exp(-54*x))+.26*(1-np.exp(-500*x))))*np.exp(-11*x),.57*v,0,out)
def noise(t,d,f,g,v,rate,p=0,rev=False):
 x=clock(d);y=filt(rng.normal(size=len(x)),[f,g],'bandpass')*np.exp(-rate*x)*(1-np.exp(-x*300))
 place(t,y[::-1] if rev else y,v,p,out)
def hit(t,v):
 noise(t,.3,900,9500,.225*v,22)
 for j in range(3):noise(t+.009*j,.046,1500,7000,.17*v,58,.25*(j-1))
 x=clock(.26);place(t,np.sin(2*np.pi*(174*x+.44*(1-np.exp(-30*x))))*np.exp(-20*x),.20*v,0,out)
def boom(t,v):
 x=clock(1.8);place(t,np.sin(2*np.pi*(36*x+.93*(1-np.exp(-15*x))))*np.exp(-2.9*x),.6*v,0,out);noise(t,1.5,2600,14900,v*.077,4)
def sweep(t,d=.95):
 noise(t-d,d,600,8500,.13,3.4/d,0,True)
 noise(t-d,d,80,400,.46,2.6/d,0,True)
# D minor, Bb major 9, F add 9, C suspended. The cadence resolves to F.
C={'d':[38,45,53,57,62,65,69],'b':[34,41,50,53,60,65,69],'f':[29,41,48,53,57,60,67],'c':[36,43,52,55,60,64,67],'g':[31,43,50,58,62,65,69],'a':[33,45,52,57,61,64,69]}
seq='ddbd fcdb fcdd bdfc bfdc adab fcdb ff'.replace(' ','')
assert len(seq)==30,len(seq)
for i,k in enumerate(seq):
 t=i*2;c=C[k]
 if i in [1,11,22,29]:continue
 loud=i in [4,5,6,7,8,9,10,16,17,18,19,20,23,24,25]
 v=1 if loud else .71
 if i==21:v=.42
 for j,n in enumerate(c[1:5]):bow(t,n,v*[.047,.034,.026,.02][j],2.24,[-.17,.35,-.41,.48][j])
 if i>=2 and i!=21:
  x=clock(2.1);z=2*np.pi*hz(c[0])*x
  env=np.interp(x,[0,.052,.26,1.52,2.08],[0,1,.8,.68,0])
  place(t,(np.sin(z)+.28*np.sin(z*2)+.14*np.sin(z*3))*env,.155*v,0,out)
 for j,n in enumerate(c[1:5]):key(t+.017*j,n,.095*v,-.16+.12*j)
 if 2<=i<21 or 23<=i<=27:
  for j,b in enumerate([4,3,5,3,4,2,5,3]):
   if (i<4 or i in [12,13,14,15,26,27]) and j%2:continue
   key(t+j*.25+rng.uniform(.004,.016),c[b],(.095 if j%2==0 else .047)*v,.38*(-1)**j)
 if loud:
  for offset,power in [(0,1),(.75,.58),(1.5,.82)]:drum(t+offset,power)
  hit(t+1,.91)
  for j in range(8):noise(t+j*.25,.145,7200,15200,.073 if j%2 else .032,34,(-1)**j*.45)
  if i>=16:
   for j in (0,.5,1,1.5):bow(t+j,c[1],.049,.8,-.12,.11)
 elif i in [2,3,12,13,14,15,26]:drum(t,.64)
# A small rising motif, with a higher answering phrase in the last act.
for start,notes in [(0,[69,65,64,62]),(4,[69,65,64,62]),(8,[72,69,67,64]),(12,[69,65,64,62]),(16,[72,69,67,64]),(20,[69,67,65]),(24,[69,65,64,62]),(28,[72,69,67,64]),(32,[72,74,76,77]),(36,[77,76,74,72]),(40,[69,73,76]),(46,[77,76,74,72]),(50,[72,74,77,79]),(54,[77,76,72,69])]:
 for j,n in enumerate(notes):
  t=start+[0,.75,1.5,2][j];key(t,n,.16 if j==0 else .13,.18)
  key(t+.375,n,.035,-.45)
  if start in (32,36,46,50):bow(t,n,.028,1.15,.22,.22)
for t in (0,4,8,12,16,24,32,36,42,46,48,52,57):boom(t,.93 if t in [0,8,32,46] else .52)
for t in (4,8,14,21,24,32,36,42,46,52,57):sweep(t,1.45 if t in [8,32,46] else .72)
for t in (2,3,22,42,43,44):
 drum(t,.5);noise(t,.12,1900,12000,.085,60)
for t,n in [(22.7,74),(23,69),(23.25,65),(43,65),(44,64),(57,65),(57.75,69),(58,72),(58.02,53),(58.04,57),(58.06,60)]:
 key(t,n,.14)
for j in range(2):
 x=clock(2.35);ir=filt(rng.normal(size=len(x)),6300)*np.exp(-x*2.7)*(1-np.exp(-x*22))
 ir[:1000]=0;ir/=np.linalg.norm(ir)
 out[:,j]+=band[:,j]+fftconvolve(band[:,j],ir)[:len(out)]*.34
x=clock(60)
out*=np.interp(x,[0,.02,21.82,22.14,22.58,22.68,41.75,42.18,43.92,44.39,44.51,45.3,45.95,46,58.35,60],[0,1,1,.12,.12,1,1,.55,.55,.31,.015,.015,1,1,1,0])[:,None]
out=np.tanh(out*1.52)*.93
with wave.open('assets/instrumental.wav','wb') as w:
 w.setparams((2,2,R,0,'NONE','NONE'));w.writeframes((out*32767).astype('<i2').tobytes())
