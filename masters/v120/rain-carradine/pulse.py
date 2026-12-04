"""Render an original electronic discharge and a brief mechanical return for the fiction prop."""
from pathlib import Path
import wave
import numpy as np

root = Path(__file__).resolve().parents[3]
rate = 24000
t = np.arange(6720) / rate
rng = np.random.default_rng(12044)
noise = rng.uniform(-1, 1, len(t))
ring = np.sin(2*np.pi*(320*t + 12*(1-np.exp(-t/.022))))
body = np.sin(2*np.pi*(65*t + 1.7*(1-np.exp(-t/.025))))
tail = .6*ring*np.exp(-t/.048) + .4*body*np.exp(-t/.056)
edge = (1-np.exp(-t/.0008)) * (.37*noise*np.exp(-t/.011) + .8*tail)
after = np.maximum(t-.072,0)
edge += (t>.072)*np.exp(-after/.012)*(.13*noise + .12*np.sin(2*np.pi*1130*after))
edge *= np.minimum(1,(.28-t)/.02)
with wave.open(str(root/'assets/audio/f44aa.wav'),'wb') as output:
    output.setparams((1,2,rate,0,'NONE',''))
    output.writeframes(np.asarray(np.clip(edge,-1,1)*22700,dtype='<i2').tobytes())
