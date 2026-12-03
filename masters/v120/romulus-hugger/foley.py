"""Original synthetic station ventilation, fingertip warning and membrane contact."""
from array import array
from math import cos, exp, pi, sin
from pathlib import Path
from random import Random
import wave

ROOT = Path(__file__).resolve().parents[3]
RATE = 24000
rng = Random(426)
def render(name, duration):
    frames = []
    count = round(duration * RATE)
    lag = 0
    for i in range(count):
        t = i / RATE
        z = rng.uniform(-1, 1)
        lag += (z-lag)*.28
        if name == 'tap':
            sample = 0
            for j, start in enumerate((.008, .135, .23, .46)):
                u = t-start
                if u >= 0:
                    env = (1-exp(-u*1200))*exp(-u*58)
                    sample += env*(lag*.95+.19*sin(2*pi*(330+j*49)*u)+.20*sin(2*pi*(1130-j*63)*u))
        elif name == 'clasp':
            env = (1-exp(-t*130))*exp(-t*17)
            sample = env*(.56*sin(2*pi*(102*t+1.8*(1-exp(-t*18))))+.48*lag)
            sample += (.46*lag+.2*sin(2*pi*164*t))*exp(-abs(t-.115)*50)
        else:
            # Integer cycles over the complete loop. The noise edges fade to
            # zero over 20 ms, leaving a continuous deterministic fan tone.
            gate = min(1, i/(RATE*.02), (count-i-1)/(RATE*.02))
            sample = (.072*sin(2*pi*47.5*t)+.032*sin(2*pi*95*t)+.014*cos(2*pi*126*t)
                      + .07*lag*gate*(.7+.3*cos(pi*t)))
        frames.append(round(max(-.90,min(.9,sample))*32767))
    return array('h', frames)

audio = array('h')
for name, duration in [('tap', .68), ('clasp', .34), ('air', 4)]:
    source = render(name, duration)
    print(name,len(audio),len(source))
    audio.extend(source)
    audio.extend([0]*432)
with wave.open(str(ROOT/'assets/audio/renaissance-huggers.wav'), 'wb') as output:
    output.setparams((1,2,RATE,0,'NONE','not compressed'))
    output.writeframes(audio.tobytes())
