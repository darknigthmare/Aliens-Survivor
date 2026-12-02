"""Synthesize the field-console PCM bank (NumPy and SciPy)."""
import numpy as np
from scipy.signal import butter, sosfilt
import math, wave, pathlib, json
R=24000
rng=np.random.default_rng(426)
out=[]; entries={}; cursor=0
def segment(name,seconds):
 global t,buf
 t=np.arange(round(R*seconds))/R; buf=np.zeros(t.size)
def env(start,decay,attack=.002):
 u=np.maximum(0,t-start)
 return (t>=start)*(1-np.exp(-u/attack))*np.exp(-u/decay)
def tone(start,freq,decay,level,end=None,slide=.04,attack=.002):
 global buf
 u=np.maximum(0,t-start); end=freq if end is None else end
 phase=end*u+(freq-end)*slide*(1-np.exp(-u/slide))
 buf+=level*np.sin(2*np.pi*phase)*env(start,decay,attack)
def noise(start,lo,hi,decay,level,attack=.002):
 global buf
 n=sosfilt(butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(0,1,len(t)))
 buf+=n*level*env(start,decay,attack)
def finish(name,level=.75,room=False):
 global buf,cursor
 if room:
  for sec,g in [(.019,.14),(.048,.10),(.081,.055)]:
   i=round(sec*R);buf[i:]+=g*buf[:-i].copy()
 buf-=buf.mean()
 fade=min(160,len(t)//4)
 buf[:fade]*=np.linspace(0,1,fade);buf[-fade:]*=np.linspace(1,0,fade)
 buf=np.tanh(buf*1.14);buf*=level/max(abs(buf).max(),.00001)
 entries[name]=[cursor,len(buf)]
 silence=round(R*.018);out.extend([buf,np.zeros(silence)]);cursor+=len(buf)+silence
def gun(name,shots,base,body,mech,level,length):
 segment(name,length)
 for i,start in enumerate(shots):
  tone(start,base*1.9,.044,.9,base*.6,.025)
  tone(start,base*6.7,.038,.35,base*2.3,.027)
  noise(start,420,4700,.026,1.1)
  noise(start+.009,42,body,.063,1.2)
  tone(start+.032,mech,.015,.22,mech*.58)
  noise(start+.039,1800,7000,.011,.67)
 finish(name,level,True)
gun('pulse',[0,.041],132,510,1340,.82,.28)
gun('smartgun',[0,.030,.066],94,680,1760,.79,.30)
gun('pistol',[0],195,840,1010,.70,.25)
gun('sentry',[0,.081],112,440,1980,.73,.33)
gun('cannon',[0],78,305,750,.89,.52)
segment('fire',.52);tone(0,253,.036,.47,68);noise(0,500,2800,.048,1.0);noise(.025,55,810,.208,1.4,.033);noise(.043,1400,5400,.13,.60,.035);finish('fire',.66,True)
segment('reload',.58)
for offset,freq in [(0,566),(.135,295),(.324,630),(.362,380)]:
 noise(offset,450,5900,.024,.74);tone(offset,freq,.025,.42,130);tone(offset+.011,1740,.017,.11)
noise(.072,700,2700,.072,.3,.022);finish('reload',.52,True)
segment('metal',.30);noise(0,1800,7800,.016,.7)
for f,a,d in [(1730,.5,.025),(2487,.23,.035),(3731,.18,.061),(1210,.36,.03)]:tone(0,f,d,a,f*.89)
finish('metal',.49,True)
segment('acid',.50);noise(0,650,2100,.043,1.1);noise(.014,1450,6200,.14,.95,.028)
for start,freq in [(.042,1410),(.085,1060),(.175,1810),(.267,1260)]: tone(start,freq,.017,.31,freq*1.6,.008)
finish('acid',.54)
segment('door',.79);noise(0,80,570,.047,1.1);tone(.024,130,.23,.36,72,.22);noise(.06,300,1850,.19,.68,.048);tone(.178,350,.09,.12,420,.11);noise(.502,120,930,.042,1.0);tone(.506,145,.091,.62,53,.035);finish('door',.65,True)
segment('tracker',.40)
for offset,level in [(0,.71),(.102,.23),(.210,.096)]:
 tone(offset,1020,.041,level,1260,.025);tone(offset,2100,.015,.15*level);noise(offset,1100,2700,.006,.27)
finish('tracker',.57)
segment('alarm',.78)
for offset in [0,.288]:
 tone(offset,402,.117,.48,540,.075,.022);tone(offset,806,.09,.18,1080,.075,.013);noise(offset,320,720,.04,.1)
finish('alarm',.64)
segment('confirm',.27);tone(0,720,.034,.45);tone(.061,1083,.057,.52);finish('confirm',.48)
segment('radio',.53)
noise(0,500,3100,.029,.78);tone(.043,1320,.04,.37);tone(.121,920,.064,.28);noise(.175,820,2650,.092,.36,.02);noise(.374,600,3800,.018,.40);finish('radio',.52)
segment('power',.83);tone(0,56,.25,.6,143,.17,.018);tone(.01,111,.30,.32,286,.19,.015);noise(0,370,1400,.089,.77);tone(.35,584,.105,.21,751,.096);finish('power',.57,True)
segment('extract',.90)
for off,f in [(0,393),(.113,591),(.241,788),(.345,986)]:tone(off,f,.127,.5);tone(off,f*2,.053,.09)
noise(.51,610,2960,.069,.13);finish('extract',.60)
segment('blast',.77);tone(0,155,.19,1.25,39,.055);noise(0,32,890,.207,1.4);noise(0,500,5900,.060,1.2);noise(.092,370,1600,.102,.39);finish('blast',.88,True)
segment('leap',.36);noise(0,480,1550,.057,.9);tone(.012,530,.07,.32,1350,.035);noise(.077,2000,5100,.058,.43);finish('leap',.56)
segment('step',.21);tone(.005,125,.027,.82,55,.023);noise(0,100,870,.041,1.2);noise(.048,1200,4400,.026,.34);finish('step',.34,True)
segment('wind',4)
nwhite=rng.normal(0,1,len(t))
buf=sosfilt(butter(2,[60,1200],btype='bandpass',fs=R,output='sos'),nwhite)*(.65+.2*np.sin(2*np.pi*t/4))+.19*np.sin(2*np.pi*46*t)+.063*np.sin(2*np.pi*92*t+.4*np.sin(2*np.pi*t/4))
finish('wind',.44)
segment('duct',4)
buf=.26*np.sin(2*np.pi*57*t)+.11*np.sin(2*np.pi*114*t+.23*np.sin(2*np.pi*t/4))+.075*np.sin(2*np.pi*171*t)
buf+=sosfilt(butter(2,[63,780],btype='bandpass',fs=R,output='sos'),rng.normal(0,1,len(t)))*(.43+.055*np.sin(2*np.pi*t/4))
finish('duct',.38)
segment('warrior',.65)
phase=2*np.pi*np.cumsum(165+200*np.exp(-((t-.12)/.105)**2)+26*np.sin(2*np.pi*32*t))/R
voice=np.sin(phase)+.51*np.sin(phase*2.74+.62*np.sin(phase*.51))+.23*np.sin(phase*5.61)
buf+=voice*env(0,.19,.037)*(.68+.32*np.sin(2*np.pi*51*t))
noise(.042,850,2600,.16,1.1,.035);noise(.19,2000,5300,.091,.73,.02);finish('warrior',.64,True)
segment('gravel',.24);noise(0,42,240,.058,1.5);noise(.023,380,1730,.066,.8)
for off in [.006,.026,.047,.069,.084]:noise(off,1400,4400,.008,.49)
finish('gravel',.34)
root=pathlib.Path(__file__).resolve().parents[2]; bank=root/'assets/audio/field-console.wav'
with wave.open(str(bank),'wb') as w:
 w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.concatenate(out)*32767).round().astype('<i2').tobytes())
print(json.dumps(entries));print(bank.stat().st_size)
