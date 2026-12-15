// Sons ORI : oscillateurs et bruit filtré déterministes, aucune bande-son reprise.
// Les WAV exportés par la même recette sont lus par le mixeur de terrain.
export const VEHICLE_AUDIO_RATE=24000;
export const VEHICLE_AUDIO_SECONDS=Object.freeze({apcDrive:4,jetLift:1.9,jetSettle:1.55});
export const VEHICLE_AUDIO_FILES=Object.freeze({
  apcDrive:"apc-drive.wav",jetLift:"cheyenne-lift.wav",jetSettle:"cheyenne-settle.wav"
});
export const VEHICLE_AUDIO_CUES=Object.freeze(Object.fromEntries(
  Object.entries(VEHICLE_AUDIO_SECONDS).map(([id,seconds])=>[id,Object.freeze([0,Math.round(seconds*VEHICLE_AUDIO_RATE)])])
));

export function vehiclePcm(id){
  if(!Object.hasOwn(VEHICLE_AUDIO_FILES,id))return null;
  const rate=VEHICLE_AUDIO_RATE,seconds=VEHICLE_AUDIO_SECONDS[id],n=Math.round(seconds*rate);
  const loop=id==="apcDrive",overlap=loop?Math.round(.18*rate):0,raw=new Float64Array(n+overlap);
  let seed=loop?577:id==="jetLift"?4156:426156,low=0,body=0,air=0,phase=0;
  for(let i=0;i<raw.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1,t=i/rate,u=Math.min(1,t/seconds);
    low+=.014*(noise-low);body+=.09*(noise-body);air+=.31*(noise-air);
    if(loop){
      // Roulement lourd sans claquement de chenilles ; la vitesse de lecture
      // vient du déplacement réel, sans simuler un régime ou une boîte de vitesses.
      const motor=.21*Math.sin(2*Math.PI*54*t)+.07*Math.sin(2*Math.PI*108*t)+.03*Math.sin(2*Math.PI*162*t);
      const roll=(.83+.10*Math.sin(2*Math.PI*8*t))*(.91*low+.30*body+.08*air);
      raw[i]=Math.tanh(1.7*(motor+roll));
    }else{
      const lift=id==="jetLift",frequency=lift?58+118*u*u:151-99*Math.sqrt(u);
      phase+=2*Math.PI*frequency/rate;
      const turbine=.12*Math.sin(phase)+.037*Math.sin(phase*2.017);
      const breath=(lift?.38+.59*u:.94-.58*u)*(1.7*low+.56*body+.19*air);
      const contact=t-.24;
      const settle=lift||contact<0?0:Math.min(1,contact/.007)*Math.exp(-14*contact)*
        (.23*Math.sin(2*Math.PI*94*contact)+.14*Math.sin(2*Math.PI*161*contact)+.35*body);
      const envelope=Math.max(0,Math.min(1,t/.024,(seconds-t)/.24));
      raw[i]=Math.tanh(1.65*(turbine+breath+settle))*envelope;
    }
  }
  const pcm=new Float32Array(n);
  if(loop){
    for(let i=0;i<n;i++)pcm[i]=raw[i+overlap];
    for(let i=0;i<overlap;i++){
      const a=i/(overlap-1)*Math.PI/2;
      pcm[n-overlap+i]=raw[n+i]*Math.cos(a)+raw[i]*Math.sin(a);
    }
    let sum=0;for(const value of pcm)sum+=value;
    const mean=sum/n;for(let i=0;i<n;i++)pcm[i]-=mean;
  }else{
    pcm.set(raw);
    // Retire le continu en suivant l'enveloppe, pour conserver des extrémités
    // nulles plutôt que déplacer le raccord du son court hors du silence.
    let sum=0,weight=0;
    const envelope=i=>i===n-1?0:Math.max(0,Math.min(1,i/rate/.024,(seconds-i/rate)/.24));
    for(let i=0;i<n;i++){sum+=pcm[i];weight+=envelope(i);}
    for(let i=0;i<n;i++)pcm[i]-=sum/weight*envelope(i);
  }
  let peak=0;for(const value of pcm)peak=Math.max(peak,Math.abs(value));
  const ceiling=loop?.42:.57;
  for(let i=0;i<n;i++)pcm[i]*=ceiling/peak;
  if(!loop){pcm[0]=0;pcm[n-1]=0;return pcm;}
  // Choisit un raccord de faible pente sans allonger ni raccourcir la boucle.
  let seam=1,delta=Infinity;
  for(let i=1;i<n;i++){
    const step=Math.abs(pcm[i]-pcm[i-1]);
    if(step<delta){delta=step;seam=i;}
  }
  const out=new Float32Array(n);
  out.set(pcm.subarray(seam));out.set(pcm.subarray(0,seam),n-seam);
  return out;
}
