"""Original synthesized nautical boss score and entrance sound.
No sampling or reconstruction of external music. Designed for seamless loop.
"""
import numpy as np, wave, subprocess, tempfile, pathlib
RATE=24000
rng=np.random.default_rng(1937)
BPM=146
BEAT=60/BPM
BAR=4*BEAT
MEASURE=16
length=round(BAR*MEASURE*RATE)
mix=np.zeros(length,dtype=np.float64)
def hz(n): return 440*2**((n-69)/12)
def env(t,d,attack=.013,release=.055):
 return np.minimum(1,t/attack)*np.minimum(1,np.maximum(0,(d-t)/release))
def voice(note,d,kind='brass'):
 t=np.arange(round(RATE*d))/RATE
 a=2*np.pi*hz(note)*t
 if kind=='brass':
  y=(np.sin(a+.016*np.sin(2*np.pi*5.3*t))+ .37*np.sin(2*a)+.17*np.sin(3*a)+.07*np.sin(5*a))
  y*=env(t,d,.024,.080)*(.91+.07*np.sin(2*np.pi*4.2*t))
 elif kind=='bass':
  y=(np.sin(a)+.25*np.sin(2*a)+.09*np.sin(3*a))*env(t,d,.009,.07)*np.exp(-.8*t)
 else:
  y=(np.sin(a)+.35*np.sin(2*a)+.13*np.sin(4*a))*env(t,d,.014,.05)*np.exp(-3.5*t)
 return y
def kick(d=.29):
 t=np.arange(round(RATE*d))/RATE
 return np.sin(2*np.pi*(48*t+10*(1-np.exp(-19*t))))*np.exp(-t*13)
def metal(d=.15):
 t=np.arange(round(RATE*d))/RATE
 n=rng.normal(0,1,len(t));n=np.diff(n,prepend=0)
 return n*.15*np.exp(-t*23)+np.sin(2*np.pi*190*t)*np.exp(-t*24)*.07
def drum(d=.30):
 t=np.arange(round(RATE*d))/RATE
 return np.sin(2*np.pi*(75*t+3*(1-np.exp(-14*t))))*np.exp(-t*10)
def add(buf,offset,signal,vol):
 i=round(offset*RATE)%len(buf);n=len(signal);a=min(n,len(buf)-i)
 buf[i:i+a]+=signal[:a]*vol
 if a<n:buf[:n-a]+=signal[a:]*vol
# Entirely original short motifs in E minor, no borrowed melodies.
roots=[40,40,43,38,40,45,43,47,40,40,43,38,40,45,47,40]
chords=[(52,55,59),(52,55,59),(55,59,62),(50,54,57),(52,55,59),(57,60,64),(55,59,62),(54,59,63),(52,55,59),(52,55,59),(55,59,62),(50,54,57),(52,55,59),(57,60,64),(54,59,63),(52,55,59)]
motifs=[(64,67,66,71,64),(67,71,69,62,66),(71,74,67,69,74),(66,69,62,64,66),
        (64,71,79,76,67),(69,72,76,71,72),(71,67,74,79,74),(75,71,66,75,71)]
for b in range(MEASURE):
 at=b*BAR;root=roots[b];ch=chords[b]
 for k in range(8):
  off=at+k*BEAT/2
  add(mix,off,voice(root+(12 if k%4==3 else 0),.185,'bass'),.15)
  add(mix,off,metal(.11),.15 if k%2 else .07)
 for k in (0,2.5):add(mix,at+k*BEAT,kick(),.32)
 for k in (1,3):add(mix,at+k*BEAT,drum(),.26)
 for k in (0,.75,2,3.25):
  for n in ch:add(mix,at+k*BEAT,voice(n,.185,'string'),.028)
 notes=motifs[b%8]
 for j,k in enumerate((0,1,1.5,2.5,3.25)):
  add(mix,at+k*BEAT,voice(notes[j],BEAT*(.48 if j in (1,4) else .83),'brass'),.071)
  if b>=8:add(mix,at+k*BEAT,voice(notes[j]-12,BEAT*.48,'string'),.038)
# Soft master limiter; no hard clips.
mix=np.tanh(mix*1.45)*.78
entry=np.zeros(round(2.32*RATE))
def linadd(buf,t,s,g):add(buf,t,s,g)
for k,n in enumerate([43,50,55,58,64]):
 linadd(entry,.08+k*.13,voice(n,.58,'brass'),.12)
for at in (0,.28,.62,1.13):linadd(entry,at,drum(.45),.30)
t=np.arange(round(1.6*RATE))/RATE;noise=rng.normal(0,1,len(t));sweep=np.diff(noise,prepend=0)*np.minimum(1,t/.53)*np.exp(-1.7*t)
linadd(entry,.21,sweep,.065)
for n in (52,55,59,64):linadd(entry,1.15,voice(n,.95,'brass'),.085)
entry=np.tanh(entry*1.4)*.8
out=pathlib.Path('www/audio')
def render(y,name):
 with tempfile.NamedTemporaryFile(suffix='.wav') as f:
  with wave.open(f.name,'wb') as w:
   w.setnchannels(1);w.setsampwidth(2);w.setframerate(RATE);w.writeframes((y*32767).astype('<i2').tobytes())
  subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f.name,'-c:a','libvorbis','-q:a','3',str(out/name)],check=True)
render(mix,'captain-battle.ogg');render(entry,'captain-entry.ogg')
