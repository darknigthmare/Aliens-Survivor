"""Rebuild original transit station effects, 24 kHz mono. No recorded samples."""
from pathlib import Path
import json
import wave

import numpy as np
from scipy.signal import butter, sosfilt

RATE = 24000
TAU = 2 * np.pi
rng = np.random.default_rng(1182014)
pcm = []
index = {}
cursor = 0


def time(length):
    return np.arange(round(length * RATE)) / RATE


def env(t, start, sustain, attack=.003):
    age = np.maximum(t - start, 0)
    return (1 - np.exp(-age / attack)) * np.exp(-age / sustain)


def tone(t, start, high, low, glide, sustain, attack=.003):
    age = np.maximum(t - start, 0)
    phase = low * age + (high - low) * glide * -np.expm1(-age / glide)
    return np.sin(TAU * phase) * env(t, start, sustain, attack)


def noise(t, low, high):
    return sosfilt(butter(2, [low,high], btype="bandpass", fs=RATE, output="sos"), rng.normal(size=len(t)))


def click(t, at, body, weight=1):
    return weight * (tone(t, at, body*1.64, body*.68, .012, .032)
                     + noise(t, 750, 5700)*env(t, at, .016))


def servo(t, start, pitch, sustain, up=True):
    age = np.maximum(t - start, 0)
    rate = pitch * (1 + (.52 if up else -.36)*-np.expm1(-age/.066))
    phase = TAU*np.cumsum(rate)/RATE
    motor = np.sin(phase)+.32*np.sin(phase*3+.24)+.12*np.sin(phase*7)
    return motor * (.77+.23*np.sin(phase*.23)) * env(t,start,sustain,.018)


def contact(t,start):
    return (noise(t,1150,7800)*(.58+.42*np.cos(TAU*(72*t+45*t*t)))
            * env(t,start,.06) + .62*tone(t,start,240,48,.015,.09))


def put(name,tone_data,peak,loop=False):
    global cursor
    tone_data -= np.mean(tone_data)
    tone_data = np.tanh(tone_data*1.25)
    if not loop:
        fade = np.linspace(0,1,96)
        tone_data[:96] *= fade
        tone_data[-96:] *= fade[::-1]
    tone_data *= peak / np.max(np.abs(tone_data))
    index[name] = [cursor,len(tone_data)]
    gap = round(.018*RATE)
    pcm.extend([tone_data,np.zeros(gap)])
    cursor += len(tone_data)+gap


t=time(.86)
# Alarmed synthetic: pitched vocal formants without speech or sampled dialogue.
voice=servo(t,.09,152,.19)+.47*servo(t,.21,403,.16,False)
put("joeWake", click(t,0,540,.43)+voice+.33*noise(t,900,2400)*env(t,.18,.17,.037),.65)
t=time(.50)
put("joeWindup", .55*click(t,.01,319)+servo(t,.033,277,.19)+.3*servo(t,.15,540,.09),.60)
t=time(.42)
put("joeImpact", click(t,.01,100)+1.4*noise(t,85,650)*env(t,.012,.066)+.44*click(t,.057,379),.77)
t=time(.70)
put("joeStun", .58*servo(t,.021,310,.26,False)+.49*noise(t,1200,4700)*env(t,.038,.18)
    +.43*tone(t,.30,440,197,.07,.094),.64)
t=time(.88)
put("joeDown", servo(t,.005,205,.18,False)+1.2*click(t,.24,87)+.6*click(t,.41,153)
    +noise(t,80,980)*env(t,.262,.089),.70)
t=time(.24)
put("batonStrike", .71*noise(t,480,2100)*np.exp(-((t-.083)/.041)**2)+.38*click(t,.022,615),.45)
t=time(.39)
put("batonHit", .76*contact(t,.007)+.71*click(t,0,175)+.38*contact(t,.088),.73)
t=time(.60)
put("empCraft", click(t,.012,588)+.69*click(t,.112,842)+.72*click(t,.225,397)
    +.33*tone(t,.335,911,986,.035,.061),.53)
t=time(.36)
put("empPlace", click(t,.004,146)+.63*noise(t,240,1600)*env(t,.081,.068,.016),.47)
t=time(.45)
put("empArm", .58*tone(t,.007,820,828,.040,.055)+.70*tone(t,.126,1245,1229,.090,.065)
    +.32*click(t,.25,705),.54)
t=time(.94)
# Device proximity chirp, fast collapse, then a soft tail. Gameplay owns the radius.
put("empPulse", .49*tone(t,.004,2030,1540,.026,.023)+1.11*contact(t,.043)
    +.71*tone(t,.047,275,42,.086,.22)+.54*noise(t,110,1620)*env(t,.06,.18,.022),.83)
t=time(.93)
put("seegsonRestore", click(t,.023,320)+servo(t,.088,66,.28)
    +.49*tone(t,.31,694,694,.041,.107)+.33*tone(t,.46,1040,1040,.04,.113),.61)
t=time(.80)
rank = .32*noise(t,250,1290)*env(t,.005,.036)
for at,f in [(.018,273),(.094,409.5),(.199,546),(.319,682.5)]:
    rank+=.54*tone(t,at,f,f,.023,.128)+.11*tone(t,at,f*2,f*2,.025,.06)
put("rankUp",rank,.59)
t=time(.42)
put("rankChoose", .6*click(t,.01,456)+.45*tone(t,.052,682.5,682.5,.032,.057)
    +.63*tone(t,.12,546,546,.04,.09),.50)

t=time(4)
freq=np.fft.rfftfreq(len(t),1/RATE)
air=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t))) *
                 (freq/(freq+100))**2 / (1+(freq/680)**3),len(t))
vent=.17*np.sin(TAU*58*t)+.10*np.sin(TAU*116*t+.021*np.sin(TAU*t/4))
room=vent + air*(.70+.16*np.sin(TAU*t/4))+.04*np.sin(TAU*290*t)
for at,f in [(.6,281),(2.46,521)]:
    room+=.041*tone(t,at,f,f*.91,.06,.075)
put("seegson",room,.39,loop=True)

dest=Path(__file__).resolve().parents[2]/"assets/audio/seegson-maintenance.wav"
with wave.open(str(dest),"wb") as out:
    out.setnchannels(1)
    out.setsampwidth(2)
    out.setframerate(RATE)
    out.writeframes(np.rint(np.concatenate(pcm)*32767).astype("<i2").tobytes())
print(json.dumps(index))
