// Création originale. Indicatifs et alarmes avec souffle de bande étroite.
// Aucune piste ni voix téléchargée.
const RATE=24000;
const tones={radioLink:[580,780],radioAlarm:[930,670,530],
  fieldDispatch:[440,554,660],gridAlarm:[784,523,392],gridBreach:[830,830,415,415],gridReady:[392,523,784],
  incidentAlarm:[760,520,760,520],liftReady:[485,650],sectorClear:[494,621,740,988]};
const banks=new WeakMap();
export function radioPcm(name){
  if(!Object.hasOwn(tones,name))return null;
  const notes=tones[name],period=.132;
  const pcm=new Float32Array(Math.round(RATE*(.088+notes.length*period)));
  let seed=127,low=0,mid=0;
  for(let i=0;i<pcm.length;i++){
    const t=i/RATE,last=(pcm.length-1-i)/RATE,n=Math.floor((t-.034)/period);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    mid+=.51*(seed/2147483648-1-mid);
    low+=.11*(mid-low);
    const crackle=(mid-low)*(.06+.31*Math.exp(-32*t)+.18*Math.exp(-37*last));
    const u=t-.034-n*period;
    const note=notes[n]?Math.sin(2*Math.PI*notes[n]*u)*Math.min(1,u/.012,(period-u)/.047):0;
    pcm[i]=(crackle+.25*note)*Math.min(1,t/.006,last/.018);
  }
  return pcm;
}

export function radioBank(ctx,name){
  if(!ctx?.createBuffer||!Object.hasOwn(tones,name))return null;
  if(!banks.has(ctx))banks.set(ctx,new Map());
  const cache=banks.get(ctx);
  if(!cache.has(name)){
    const pcm=radioPcm(name),buffer=ctx.createBuffer(1,pcm.length,RATE);
    buffer.getChannelData(0).set(pcm);
    cache.set(name,{buffer,cues:{[name]:[0,pcm.length]}});
  }
  return cache.get(name);
}

// La synthèse système ne traverse pas Web Audio. Utiliser uniquement une voix
// française explicitement locale, libre et disponible maintenant. Ne pas mettre
// d’annonce en file d’attente, y compris si le navigateur n'a pas encore de voix.
export function localRadio(){
  let active;
  function stop(){
    if(!active)return;
    active=null;
    try { globalThis.speechSynthesis?.cancel(); } catch {}
  }
  function say(text,volume){
    try{
      const synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance;
      if(!volume||!synth||!Utterance||synth.pending||synth.speaking||synth.paused)return;
      const voice=synth.getVoices().find(v=>v.localService===true&&/^fr(-|_|$)/i.test(v.lang));
      if(!voice)return;
      const line=new Utterance(text);
      line.lang=voice.lang;line.voice=voice;line.volume=volume*.72;line.rate=1.09;
      line.onerror=line.onend=()=>{if(active===line)active=null;};
      active=line;
      synth.speak(line);
    }catch{active=null;}
  }
  return {say,stop};
}
