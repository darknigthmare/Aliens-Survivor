// Bible 01 §5: original combat rules, not properties of film equipment.
// Callers supply only living, visible, in-range candidates. Selection consumes no RNG.
export const TARGETING = Object.freeze({holdTicks:15, dangerRadius:160});
// Bible 01 §5, ORI. Treat contacts within one tile of the nearest as a
// proximity band. A distant marked elite must not divert fire across a room.
export const TACTICAL_FOCUS = Object.freeze({proximity:32, defenseRadius:96});
const TAU=Math.PI*2;
const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const windups=["windup","rWindup","chargeWindup","resinWindup","debrisWindup","ambushWindup","tailWindup","ashWindup","floodWindup","shoreWindup","freightWindup","ventWindup","foldWindup","tremorWindup","scaffoldWindup","railWindup","hatchWindup"];
export function threatTier(origin,e){
  if(e.type==="hugger"&&e.motion?.phase==="attached")return 0;
  if(distance2(origin,e)>TARGETING.dangerRadius**2)return 4;
  if(e.type==="hugger"&&e.motion?.phase==="leap")return 1;
  if(e.type==="hugger"&&e.motion?.phase==="coil")return 2;
  if(e.motion?.phase==="windup"||windups.some(key=>e[key]>0))return 3;
  return 4;
}
export function compareTargets(origin,a,b){return distance2(origin,a)-distance2(origin,b)||a.id-b.id;}
export const smartgunTargetCount=(evolved,rank)=>(evolved?3:1)+(rank>=3?1:0);

function denseCone(origin,pool,half){
  const angles=pool.map(e=>({e,a:Math.atan2(e.y-origin.y,e.x-origin.x)})).sort((a,b)=>a.a-b.a||a.e.id-b.e.id);
  const ring=[...angles.map(v=>({...v,a:v.a-TAU})),...angles,...angles.map(v=>({...v,a:v.a+TAU}))];
  let left=0,right=0,best=null,count=-1;
  for(const item of angles){
    while(left<ring.length&&ring[left].a<item.a-half-1e-10)left++;
    right=Math.max(right,left);while(right<ring.length&&ring[right].a<=item.a+half+1e-10)right++;
    const n=right-left;
    if(n>count||n===count&&compareTargets(origin,item.e,best)<0){best=item.e;count=n;}
  }
  return best;
}
function denseGroup(origin,pool,radius,visible){
  const cells=new Map(),key=(x,y)=>x+","+y;
  for(const e of pool){const k=key(Math.floor(e.x/radius),Math.floor(e.y/radius));if(!cells.has(k))cells.set(k,[]);cells.get(k).push(e);}
  let best=null,count=-1;
  for(const e of pool){
    const x=Math.floor(e.x/radius),y=Math.floor(e.y/radius);let n=0;
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const other of cells.get(key(x+dx,y+dy))??[])
      if(distance2(e,other)<=radius**2&&visible(e,other))n++;
    if(n>count||n===count&&compareTargets(origin,e,best)<0){best=e;count=n;}
  }
  return best;
}
function threatensObjective(e,point,tick,visible){
  return e.speed>0&&e.damage>0&&!(e.stunUntil>tick)&&!(e.staggerUntil>tick)&&
    !(e.motion?.phase==="stunned"&&e.motion.until>tick)&&
    distance2(e,point)<=TACTICAL_FOCUS.defenseRadius**2&&visible(point,e);
}
export function selectTacticalTarget(origin,slot,pool,tick,{kind="nearest",radius=42,half=.45,visible=()=>true,marked=null,objective=null}={}){
  if(!pool.length)return null;
  // Classify once per contact. Preserve pool order for the two area selectors.
  const eligible=[];
  const lock=slot.aimLock?.until>tick?slot.aimLock.id:null;
  let tier=Infinity,nearest=null,retained=null;
  for(const e of pool){
    const danger=threatTier(origin,e);
    if(danger>tier)continue;
    if(danger<tier){tier=danger;eligible.length=0;nearest=retained=null;}
    if(e.id===lock)retained=e;
    if(!nearest||compareTargets(origin,e,nearest)<0)nearest=e;
    eligible.push(e);
  }
  if(retained)return retained; // Higher danger, death, obstruction and lost range interrupt immediately.
  if(tier!==4||eligible.length===1)return nearest;
  if(kind==="cone")return denseCone(origin,eligible,half);
  if(kind==="group")return denseGroup(origin,eligible,radius,visible);
  if(!marked&&!objective)return nearest;
  // Anchor the entire band to the absolute nearest, never to the last winner.
  const limit=(Math.sqrt(distance2(origin,nearest))+TACTICAL_FOCUS.proximity)**2;
  let elite=null,threat=null;
  for(const e of eligible){
    if(distance2(origin,e)>limit)continue;
    if(marked&&(e.type==="elite"||e.finalElite===true)&&marked(e)){
      if(!elite||compareTargets(origin,e,elite)<0)elite=e;
    }else if(!elite&&objective&&threatensObjective(e,objective,tick,visible)){
      if(!threat||compareTargets(origin,e,threat)<0)threat=e;
    }
  }
  return elite??threat??nearest;
}
export function rememberTacticalTarget(slot,target,tick){
  if(slot.aimLock?.id===target.id&&slot.aimLock.until>tick)return;
  slot.aimLock={id:target.id,until:tick+TARGETING.holdTicks};
}
export function validAimLock(lock,tick,nextId){
  return !!lock&&typeof lock==="object"&&!Array.isArray(lock)&&Object.keys(lock).sort().join()==="id,until"&&
    Number.isSafeInteger(lock.id)&&lock.id>0&&lock.id<nextId&&Number.isSafeInteger(lock.until)&&lock.until>=0&&lock.until<=tick+TARGETING.holdTicks;
}
