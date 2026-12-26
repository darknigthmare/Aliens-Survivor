// The last 30 active seconds of presentation intervals, not simulation ticks.
// Nothing leaves this tab. The only persisted value is the player's option.
export const LIGHT_KEY="as-expedition-light-canvas";
export const AUTO_KEY="as-expedition-auto-canvas";
export const fieldDensity=(dpr,light)=>Math.min(light?1:2,dpr>0&&Number.isFinite(dpr)?dpr:1);

// Décision sur des fenêtres actives de 2 s. Les seuils de descente et de
// remontée sont séparés. Un retour trop coûteux double le délai du prochain
// essai, pour éviter de redimensionner sans cesse le terrain.
export function adaptiveField(){
  let last=null,ms=0,n=0,slow=0,bad=0,good=0,recovery=6,trial=0,changes=0;
  const suspend=()=>{last=null;};
  function reset(){
    suspend();ms=n=slow=bad=good=trial=changes=0;recovery=6;
  }
  function sample(now,light){
    if(!Number.isFinite(now)){suspend();return light;}
    const dt=last===null?0:now-last;last=now;
    if(dt<=0||dt>2000)return light;
    ms+=dt;n++;if(dt>50)slow++;
    if(ms<2000)return light;
    const fps=n*1000/ms,ratio=slow/n;
    ms=n=slow=0;
    if(!light){
      bad=fps<32||ratio>=.12?bad+1:0;
      if(bad>=2){
        if(trial)recovery=Math.min(60,recovery*2);
        bad=trial=0;changes++;
        return true;
      }
      if(trial&&!--trial)recovery=6;
    }else{
      good=fps>=52&&ratio<.025?good+1:0;
      if(good>=recovery){
        good=0;trial=5;changes++;
        return false;
      }
    }
    return light;
  }
  return {sample,reset,suspend,changes:()=>changes};
}
const PERIOD=30000,CAPACITY=8192;

export function frameHistory(){
  const frames=new Float64Array(CAPACITY);
  let length=0,write=0,sum=0,last=null,width=0,height=0;
  function reset(){
    write=length=sum=width=height=0;last=null;
  }
  function suspend(){last=null;}
  function sample(now,w,h){
    if(!Number.isFinite(now)||!w||!h){suspend();return;}
    if(w!==width||h!==height){reset();width=w;height=h;}
    const delta=last===null?0:now-last;
    last=now;
    if(delta<=0)return;
    while(length&&(length>=CAPACITY||sum+delta>PERIOD)){
      sum-=frames[(write-length+CAPACITY)%CAPACITY];
      length--;
    }
    frames[write]=delta;
    write=(write+1)%CAPACITY;
    sum+=delta;length++;
  }
  function read(){
    if(!length)return null;
    const sorted=Array.from({length},(_,i)=>frames[(write-length+i+CAPACITY)%CAPACITY]).sort((a,b)=>a-b);
    return {width,height,frames:length,ms:sum,fps:length*1000/sum,p95:sorted[Math.ceil(length*.95)-1],
      slow:sorted.filter(dt=>dt>50).length};
  }
  return {sample,reset,suspend,read};
}
const format=n=>n.toFixed(1).replace(".",",");
export function frameReport(row){
  if(!row||row.ms<1000||row.frames<2)return "Jouez quelques secondes puis revenez ici pour lire les mesures.";
  return [row.width+" × "+row.height+" px  ·  "+format(row.ms/1000)+" s de jeu",
    format(row.fps)+" images/s en moyenne",
    "95 % des intervalles ≤ "+format(row.p95)+" ms",
    "Plus de 50 ms entre deux images  ·  "+row.slow+"/"+row.frames].join("\n");
}

// Compare les deux réglages dans le même secteur, sans mélanger la marche,
// les véhicules et l’extraction. Le tri des intervalles reste réservé à la pause.
export const profileLabels={walk:"À pied",loader:"Loader",apc:"APC",convoy:"Convoi",dropship:"Navette",extract:"Extraction"};
export function activity(s){
  if(s.horde?.hold>0)return "extract";
  const vehicle=s.vehicles[s.seat];
  if(vehicle?.kind==="apc"&&(s.convoy?.mode==="auto"||s.convoy?.mode==="stopping"||s.relief?.phase==="transit"))return "convoy";
  return vehicle?.kind??"walk";
}

export function fieldProfiles(){
  const tracks=new Map();
  let active=null,area=null,w=0,h=0,ratio=0;
  function reset(){
    active=null;tracks.clear();area=null;
  }
  function suspend(){
    active?.suspend();active=null;
  }
  function sample(now,state,width,height,dpr,light){
    if(area!==state.zone||w!==width||h!==height||ratio!==dpr){
      reset();area=state.zone;w=width;h=height;ratio=dpr;
    }
    const key=activity(state);
    if(!tracks.has(key))tracks.set(key,[]);
    const rows=tracks.get(key),slot=Number(light);
    const next=rows[slot]??=frameHistory();
    if(active!==next){suspend();active=next;}
    next.sample(now,w,h);
  }
  function compare(){
    const report=[];
    for(const [key,pair] of tracks){
      const samples=[0,1].map(n=>{
        const row=pair[n]?.read();
        return row?.ms>=1000&&row.frames>1?row:null;
      });
      if(samples.some(Boolean))report.push({key,samples});
    }
    return report;
  }
  return {sample,reset,suspend,compare};
}
