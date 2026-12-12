// Short mechanical cues synthesized on demand. No borrowed samples and no
// callbacks or timers running after the simulation has been paused.
const RATE=24000;
const RECIPES=Object.freeze({
  ductHiss:    {seconds:1.12,from:176,to:148,air:.42,body:.026,click:2},
  groundMotor: {seconds:1.36,from:59,to:74,air:.17,body:.24,click:2},
  gridHum:     {seconds:1.55,from:96,to:100,air:.08,body:.23,click:2},
  railMotor:   {seconds:1.48,from:236,to:163,air:.14,body:.14,click:2},
  flightWhine: {seconds:1.74,from:132,to:166,air:.32,body:.16,click:2},
  rainGust:    {seconds:1.68,from:118,to:61,air:.36,body:.044,click:2},
  loaderStep:  {seconds:.22,from:110,to:44,air:.10,body:.38,click:.018},
  loaderGrip:  {seconds:.39,from:240,to:670,air:.16,body:.11,click:.28},
  loaderLower: {seconds:.42,from:530,to:155,air:.12,body:.13,click:.32},
  wheelBrake:  {seconds:.35,from:125,to:70,air:.22,body:.10,click:.05},
  jetLift:     {seconds:.92,from:64,to:185,air:.15,body:.21,click:.08},
  jetSettle:   {seconds:.81,from:150,to:55,air:.13,body:.22,click:.61}
});
const cache=new WeakMap();

export function mechanicalPcm(id){
  if(!Object.hasOwn(RECIPES,id))return null;
  const {seconds,from,to,air,body,click}=RECIPES[id];
  const data=new Float32Array(Math.round(seconds*RATE));
  let seed=213,low=0;
  for(let i=0;i<data.length;i++){
    const t=i/RATE, u=t/seconds;
    const phase=2*Math.PI*t*(from+.5*(to-from)*u);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    low+=.2*(noise-low);
    const motor=Math.sin(phase)+.31*Math.sin(phase*2.013);
    const envelope=seconds>1?Math.sin(u*Math.PI)**2*(.9+.08*Math.sin(23*u)):
      Math.min(1,t/.018,(seconds-t)/.11)*(id==="loaderStep"?Math.exp(-14*t):.83-.27*u);
    const hit=t-click;
    const impact=hit<0?0:Math.min(1,hit/.003)*Math.exp(-37*hit)*(.25*Math.sin(2*Math.PI*157*hit)+.33*low);
    data[i]=((body*motor+air*(low+.26*noise))*envelope+impact)*Math.min(1,(data.length-1-i)/120);
  }
  return data;
}

// Compatible with the normal voice budget, spatialization, volume and limiter.
export function mechanicalBank(context,name){
  if(!context || !Object.hasOwn(RECIPES,name))return null;
  if(!cache.has(context))cache.set(context,new Map());
  const banks=cache.get(context);
  if(!banks.has(name)){
    const pcm=mechanicalPcm(name),buffer=context.createBuffer(1,pcm.length,RATE);
    buffer.getChannelData(0).set(pcm);
    banks.set(name,{buffer,cues:{[name]:[0,pcm.length]}});
  }
  return banks.get(name);
}
