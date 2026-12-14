// Créations originales : aucune prise de son, piste de film ou musique reprise.
// La recette pure sert à exporter les WAV lus par le mixeur de terrain existant.
export const WEATHER_RATE=24000;
export const WEATHER_SECONDS=6;
export const WEATHER_FILES=Object.freeze({
  hadleyWind:"hadley-wind.wav",
  hadleyRain:"hadley-rain.wav",
  dropshipWash:"dropship-wash.wav"
});

export function weatherPcm(name){
  if(!Object.hasOwn(WEATHER_FILES,name))return null;
  const n=WEATHER_RATE*WEATHER_SECONDS,overlap=Math.round(WEATHER_RATE*.24);
  const raw=new Float64Array(n+overlap);
  let seed=name==="hadleyWind"?426:name==="hadleyRain"?155:2179;
  let low=0,body=0,air=0,drops=0;
  for(let i=0;i<raw.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1,t=i/WEATHER_RATE;
    low+=.009*(noise-low);body+=.078*(noise-body);air+=.36*(noise-air);
    if(name==="hadleyWind"){
      const gust=.76+.13*Math.sin(t*2.7)+.07*Math.sin(t*5.1);
      raw[i]=(low*2.8+(body-low)*.47)*gust;
    }else if(name==="hadleyRain"){
      // De minuscules impacts amortis, noyés dans le ruissellement ; pas de tonnerre.
      drops=drops*.982+(seed%1799===0?.34:0);
      raw[i]=.46*air+.23*(body-low)+drops*(.33*Math.sin(t*2*Math.PI*697)+.19*noise);
    }else{
      const turbine=.073*Math.sin(2*Math.PI*73*t)+.028*Math.sin(2*Math.PI*147*t);
      raw[i]=(1.9*low+.48*(body-low)+.14*air+turbine)*(.91+.055*Math.sin(t*9.3));
    }
  }
  // Recouvrement égal-puissance. Il évite le creux d'une enveloppe début/fin
  // à chaque tour ; l'entrée/sortie est fondue par les gains Web Audio.
  const pcm=new Float32Array(n);
  for(let i=0;i<n;i++)pcm[i]=raw[i+overlap];
  for(let i=0;i<overlap;i++){
    const a=i/(overlap-1)*Math.PI/2;
    pcm[n-overlap+i]=raw[n+i]*Math.cos(a)+raw[i]*Math.sin(a);
  }
  let sum=0;for(const value of pcm)sum+=value;
  const mean=sum/n;let peak=0;
  for(let i=0;i<n;i++){pcm[i]-=mean;peak=Math.max(peak,Math.abs(pcm[i]));}
  const level=name==="dropshipWash"?.44:.42;
  for(let i=0;i<n;i++)pcm[i]*=level/peak;
  // Rotation d'une boucle continue vers un raccord de faible pente. Aucun
  // échantillon n'est supprimé et la durée demeure exactement six secondes.
  let seam=1,delta=Infinity;
  for(let i=1;i<n;i++){
    const step=Math.abs(pcm[i]-pcm[i-1]);
    if(step<delta){delta=step;seam=i;}
  }
  const out=new Float32Array(n);
  out.set(pcm.subarray(seam));out.set(pcm.subarray(0,seam),n-seam);
  return out;
}
