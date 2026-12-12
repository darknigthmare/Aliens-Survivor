// ORI field protocols from bible07: bounded deployments, never new film equipment.
export const DEPLOYMENTS=Object.freeze({baseSentries:2,maxSentries:3,sentryRadius:12,pairOffset:36,
  mines:12,mineSeparation:24,strikes:6,barrageSpacing:56,barrageDelay:90,barrageStagger:15,corrosionTicks:180});
export const SENTRY_CHANNELS=Object.freeze(['A','B','C']);
const rank=n=>Number.isInteger(n)?Math.max(0,Math.min(5,n)):0;
export const sentryCapacity=n=>DEPLOYMENTS.baseSentries+(rank(n)===5?1:0);
export const circuitLifetime=(ticks,n)=>Math.round(ticks*(1+.1*rank(n)));
export const circuitInterval=(ticks,n)=>Math.max(1,Math.round(ticks/(1+.1*rank(n))));
export const acidProtected=n=>rank(n)>=3;
export const sentryIntegrity=turret=>1-Math.max(0,Math.min(DEPLOYMENTS.corrosionTicks,turret.corrosionTicks??0))/DEPLOYMENTS.corrosionTicks;
export const freeSentryChannel=sentries=>SENTRY_CHANNELS.find(id=>!sentries.some(t=>t.channel===id))??null;
const separation=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

// A pair is reserved atomically: both sites and two free instance slots are required.
export function sentryNetwork(run,heading,circuits,canPlace) {
  if(run.sentries.length+2>sentryCapacity(circuits))return null;
  const points=[-1,1].map(side=>({x:run.p.x-Math.sin(heading)*side*DEPLOYMENTS.pairOffset,
    y:run.p.y+Math.cos(heading)*side*DEPLOYMENTS.pairOffset}));
  if(!points.every(p=>canPlace(p)&&run.sentries.every(t=>separation(t,p)>=2*DEPLOYMENTS.sentryRadius)
    &&run.enemies.every(e=>e.dead||separation(e,p)>=e.r+DEPLOYMENTS.sentryRadius)))return null;
  return points;
}

export function canSeedMine(run,canPlace) {
  return run.p.marineLastStep===run.tick&&run.mines.length<DEPLOYMENTS.mines&&canPlace(run.p)
    &&run.mines.every(m=>separation(m,run.p)>=DEPLOYMENTS.mineSeparation);
}

// Three ordered impacts along the firing bearing; geometry/budget failure spends no charge.
export function barrageLine(run,target,heading,canPlace) {
  if(run.strikes.length+3>DEPLOYMENTS.strikes)return null;
  const points=[-1,0,1].map((offset,i)=>({x:target.x+Math.cos(heading)*offset*DEPLOYMENTS.barrageSpacing,
    y:target.y+Math.sin(heading)*offset*DEPLOYMENTS.barrageSpacing,
    at:run.tick+DEPLOYMENTS.barrageDelay+i*DEPLOYMENTS.barrageStagger}));
  return points.every(canPlace)?points:null;
}

// Exposure accumulates once per simulated tick, never once per overlapping puddle.
// Existing deployed lifetimes stay absolute; acquiring Circuits does not refill them or erase wear.
export function corrodeSentries(run,circuits,visible) {
  if(acidProtected(circuits))return 0;
  let destroyed=0;
  for(const turret of run.sentries){
    if(turret.ammo<=0||turret.expires<=run.tick)continue;
    if(!run.acid.some(a=>a.until>run.tick&&separation(a,turret)<a.r+DEPLOYMENTS.sentryRadius&&visible(a,turret)))continue;
    turret.corrosionTicks=Math.min(DEPLOYMENTS.corrosionTicks,(turret.corrosionTicks??0)+1);
    if(turret.corrosionTicks===DEPLOYMENTS.corrosionTicks){turret.expires=run.tick;destroyed++;}
  }
  return destroyed;
}
