// The last 30 active seconds of presentation intervals, not simulation ticks.
// Nothing leaves this tab. The only persisted value is the player's option.
export const LIGHT_KEY="as-expedition-light-canvas";
export const fieldDensity=(dpr,light)=>Math.min(light?1:2,dpr>0&&Number.isFinite(dpr)?dpr:1);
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
