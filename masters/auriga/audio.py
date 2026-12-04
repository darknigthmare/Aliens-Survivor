"""Original Auriga underwater room tone and waterline transitions, mono 24 kHz PCM."""
from pathlib import Path
import json
import wave
import numpy as np

rate=24000
rng=np.random.default_rng(2379)
pcm=[]
cues={}
cursor=0


def low_noise(size,cutoff):
    freq=np.fft.rfftfreq(size,1/rate)
    spectrum=np.fft.rfft(rng.normal(size=size))
    return np.fft.irfft(spectrum/(1+(freq/cutoff)**4),size)


def add(name,signal,peak):
    global cursor
    signal=signal-np.mean(signal)
    signal*=peak/np.max(np.abs(signal))
    cues[name]=[cursor,len(signal)]
    pcm.extend((signal,np.zeros(432)))
    cursor+=len(signal)+432


t=np.arange(int(.92*rate))/rate
bubble=np.zeros_like(t)
for start,f in ((.04,448),(.11,375),(.19,317),(.26,521),(.41,268)):
    age=np.maximum(0,t-start)
    form=(1-np.exp(-age/.006))*np.exp(-age/.043)
    bubble+=.31*form*np.sin(2*np.pi*(f*age+f*.8*age*age))
wash=(1-np.exp(-t/.022))*np.exp(-t/.20)
add("aurigaDive",(bubble+low_noise(len(t),680)*wash)*np.minimum(1,(t[-1]-t)/.025),.54)
t=np.arange(int(.84*rate))/rate
lift=np.sin(np.pi*t/(t[-1]+1/rate))**2
foam=low_noise(len(t),1800)-.67*low_noise(len(t),480)
add("aurigaAir",foam*lift*(.75+.25*np.sin(2*np.pi*t*6))+.13*lift*np.sin(2*np.pi*(171*t-23*t*t)),.48)

t=np.arange(4*rate)/rate
phase=2*np.pi*t/4
bed=(.23*np.sin(2*np.pi*42*t)+.10*np.sin(2*np.pi*84*t+.23*np.sin(phase))+
     low_noise(len(t),190)*(.7+.22*np.cos(phase))+.04*np.sin(2*np.pi*187*t+.2*np.cos(phase)))
# The generated noise is FFT-periodic over the exact four-second region.
add("aurigaFlooded",bed,.38)
dest=Path(__file__).resolve().parents[2]/"assets/audio/auriga-water.wav"
with wave.open(str(dest),"wb") as out:
    out.setparams((1,2,rate,0,"NONE","not compressed"))
    out.writeframes(np.rint(np.concatenate(pcm)*32767).astype("<i2").tobytes())
print(json.dumps(cues))
