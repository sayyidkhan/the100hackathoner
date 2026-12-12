"""One More, Can? • 128 BPM guitar and dance mix made with GarageBand Apple Loops."""
from loops import *
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
rng=np.random.default_rng(85)
beat=60/128
N=round(beat*R)
bar=N*4
L=R*60
def flt(x,f,kind='low'):
 return sosfilt(butter(2,f,btype=kind,fs=R,output='sos'),x,axis=0)
def fade(x,n=190):
 y=x.copy()
 y[:n]*=np.linspace(0,1,n)[:,None]
 y[-n:]*=np.linspace(1,0,n)[:,None]
 return y
def loop(name,n):
 x,t=take(name)
 return fade(resample_poly(x,n*bar//np.gcd(n*bar,len(x)),len(x)//np.gcd(n*bar,len(x)),axis=0)[:n*bar],80)
def at(t):return round(t*R)
def tm(n):return np.arange(n)/R
def env(n,pts):return np.interp(tm(n),[p for p,v in pts],[v for p,v in pts])[:,None]
def place(dst,t,y,v=1):
 k=at(t);q=min(len(y),L-k)
 if q>0:dst[k:k+q]+=y[:q]*v
def track():return np.zeros((L,2))
music=track();drums=track();fx=track();lead=track()
guitar=loop('Sugar Sweet Guitar',4)
pad=loop('Sugar Sweet Synth',4)
bass=loop('Sugar Sweet Bass',4)
kit=loop('Kyle - Chorus',8);verse=loop('Kyle - Verse',8)
club=loop('Duncan - Chorus',8);house=loop('Julian - Chorus',8)
roll=loop('Big Snare Roll Topper',2)
dur=4*bar/R
def riff(note):
 x=tm(N*2)
 f=440*2**((note-69)/12)*128/125
 z=f*2*np.pi*x
 def patch(p):
  k=z*p
  return np.tanh((np.sin(k)+.44*np.sin(2*k+.16)+.29*np.sin(3*k+.27)+.17*np.sin(4*k)+.14*np.sin(5*k))*1.4)
 y=np.stack([patch(.997)+patch(1),patch(1.003)+patch(1)],axis=1)
 return y*((1-np.exp(-310*x))*(.46*np.exp(-18*x)+.54*np.exp(-6*x)))[:,None]
def hook(dst,start,notes,vel):
 for j,n,v in notes:
  a=riff(n)
  t=start+j*beat
  place(dst,t,a,vel*v)
  place(dst,t+beat*.75,a[:,::-1],vel*v*.24)
  place(dst,t+beat*1.5,a,vel*v*.1)
motif=[(0,76,1),(.75,79,.96),(1.5,81,1),(2.5,79,.88),(3.5,76,.9),(4.5,72,1),(5,76,.77),(6.5,74,.85),(7,72,.8),(8,69,1),(8.75,72,.93),(9.5,76,.96),(10.5,79,.88),(11.5,76,.88),(12.5,72,1),(13,69,.72),(14.5,67,.85),(15,69,.74)]
# The first bar is already moving. Two short breaks land on the prize and the reveal.
answer=[(0,79,.95),(.75,76,.74),(1.5,79,1),(2,84,.89),(3,81,.99),(3.75,79,.83),(5,76,.94),(6.5,72,.85),(7.25,74,.63),(8,76,.87),(9.5,79,.9),(10.5,81,.9),(11,79,.81),(12,76,.8),(13.5,72,.89),(14.5,69,.7),(15,72,.8)]
for i in range(8):
 t=i*dur
 g,b,p,live,dance,mel=[
 (.077,.076,.029,.065,.071,.045),(.085,.093,.043,.073,.108,.089),
 (.061,.090,.056,.060,.104,.010),(.027,.102,.059,.092,.038,.0),
 (.078,.09,.046,.049,.113,.093),(.049,.085,.049,.087,.076,.015),
 (.083,.101,.048,.077,.105,.105),(.069,.091,.057,.097,.081,.075)][i]
 j=i%2
 sl=slice(j*4*bar,(j+1)*4*bar)
 a=guitar*g+bass*b+pad*p
 if i==0:a[:bar]=flt(a[:bar],2100)
 pulse=np.interp((np.arange(4*bar)%N)/N,[0,.07,.39,.97,1],[.72,.67,1,1,.72])
 place(music,t,a*pulse[:,None])
 dd=kit[sl] if i in [1,3,5,6,7] else verse[sl]
 bb=club[sl] if i in [0,1,2,6,7] else house[sl]
 place(drums,t,dd*live+bb*dance)
 hook(lead,t,answer if i in (4,7) else motif if i in (1,6) else motif[::2],mel)
def splash(t,reverse=False,d=.64,g=.06):
 x=tm(at(d))
 y=flt(rng.normal(size=(len(x),2)),[3100,14000],'band')*np.exp(-4*x[:,None]/d)
 place(fx,t-d if reverse else t,fade(y[::-1] if reverse else y),g)
def impact(t):
 x=tm(R)
 y=np.sin(2*np.pi*(46*x+3.6*(1-np.exp(-22*x))))*np.exp(-5*x)
 place(fx,t,fade(np.stack([y,y],axis=1)),.36)
 splash(t,d=1.14,g=.074)
for t in [0,4,7.5,15,25,30,37.5,46,52.5,57]:
 impact(t)
 if t:splash(t,True,.53,.077)
for when in [7.5,22.5,30,42,57]:
 place(fx,when-2*beat,roll[-2*N:]*np.linspace(.01,.076,2*N)[:,None])
# Filter back the ensemble on the return to the auditorium.
combined=music+lead
for a in [combined,drums]:
 a[at(45.5):at(57.25)]=a[at(45.4375):at(57.1875)].copy()

filtered=flt(combined,785)
switch=env(L,[(0,0),(21.9,0),(22.49,.7),(23.3,.5),(24,0),(41.78,0),(42.12,1),(45.95,1),(46,0),(60,0)])
combined+=(filtered-combined)*switch
drums*=env(L,[(0,1),(3.48,1),(3.7,.08),(3.97,.08),(4,1),(22.28,1),(22.48,0),(23.30,0),(23.44,.6),(24.95,.6),(25,1),(41.85,1),(42.12,.16),(43.9,.1),(44,0),(45.986,0),(46,1),(56.9,1),(57.12,0)])
combined*=env(L,[(0,1),(22.34,1),(22.5,.06),(23.2,.04),(23.44,1),(41.9,1),(42.1,.74),(44,.65),(44.92,0),(45.98,0),(46,1),(56.95,1),(57.08,0)])
splash(46,True,1.32,.128)
hook(fx,22.5,[(0,84,.8),(.5,79,.67)],.088)
# Final ringing chord.
place(fx,57,fade(guitar[:bar],520)*np.exp(-1.6*tm(bar))[:,None],.113)
hook(fx,57,[(0,60,.87),(.05,67,.7),(.1,72,.87),(.16,76,.97),(.74,79,.7),(1.5,84,.94)],.145)
x=tm(at(2));ir=flt(rng.normal(size=len(x)),6300)*np.exp(-x*2.4)
ir[:1900]=0;ir/=np.linalg.norm(ir)
for c in [0,1]:fx[:,c]+=fftconvolve(fx[:,1-c],ir)[:L]*.21
y=flt(combined+drums+fx,32,'high')
y=np.tanh(y*2.05)*.94
save('Upbeat.wav',fade(y,440))
