// Infini (bible 22 §1): an ORIGINAL survivor ruleset, unlocked by extraction from Hadley.
// Difficulty and pressure numbers are prototype tuning, not measured human balance.
// No unbounded milestone history, infinite numeric duration or new serialized field is needed.
export const ENDLESS_MISSION = "mission_survival_endless";
export const ENDLESS_UNLOCK = "mode:endless";
export const ENDLESS = Object.freeze({
  cycleSeconds:1800, withdrawAt:1500, leaderAt:1440, leaderHp:900,
  spawnStep:.12, maxSpawn:1.6, hpStep:.1, maxHp:1.5, maxEliteCount:3,
  dropCap:12000,chestCap:100
});
export const ENDLESS_ELITE_TIMES = Object.freeze([...Array.from({length:11},(_,i)=>180+i*120),ENDLESS.leaderAt]);
export const isEndless = id => id===ENDLESS_MISSION;
export const endlessUnlocked = profile => Array.isArray(profile?.unlocks) && profile.unlocks.includes(ENDLESS_UNLOCK);
function elapsed(seconds) {
  if(!Number.isFinite(seconds)||seconds<0)throw new RangeError("Infini : temps fini et positif requis");
  return seconds;
}
export const endlessCycle = seconds => Math.floor(elapsed(seconds)/ENDLESS.cycleSeconds);
export const endlessClock = seconds => elapsed(seconds)%ENDLESS.cycleSeconds;
export const endlessPressure = seconds => Math.min(ENDLESS.maxSpawn,1+endlessCycle(seconds)*ENDLESS.spawnStep);
export const endlessHpFactor = seconds => Math.min(ENDLESS.maxHp,1+endlessCycle(seconds)*ENDLESS.hpStep);

// Local milestones remain bounded to the difficulty's schedule (at most 24 entries). The
// mandatory leader takes priority at 24:00 even if an earlier elite could not find a socket.
export function endlessDue(seconds,milestones,schedule=ENDLESS_ELITE_TIMES) {
  const clock=endlessClock(seconds),cycle=endlessCycle(seconds);
  if(!Array.isArray(milestones)||!Array.isArray(schedule))throw new TypeError("Infini : jalons invalides");
  let at=null;
  if(clock>=ENDLESS.leaderAt){if(!milestones.includes(ENDLESS.leaderAt))at=ENDLESS.leaderAt;}
  else for(const candidate of schedule)
    if(Number.isSafeInteger(candidate)&&candidate>0&&candidate<ENDLESS.leaderAt&&candidate<=clock&&
      !milestones.includes(candidate)&&(at===null||candidate<at))at=candidate;
  if(at===null)return null;
  const leader=at===ENDLESS.leaderAt;
  const count=leader?1:Math.min(ENDLESS.maxEliteCount,(at<600?1:at<1200?2:3)+Math.min(cycle,2));
  const hp=Math.round((leader?ENDLESS.leaderHp:100+at/3)*endlessHpFactor(seconds));
  return {at,cycle,leader,count,hp};
}

// Call once just after tick++ in core.step. A save at the boundary resumes on the next tick,
// without replaying the reset. First-leader victory flags deliberately survive every cycle:
// once extraction is earned, a later leader cannot close the voluntary withdrawal route.
export function advanceEndlessCycle(run) {
  if(!isEndless(run.missionId)||!Number.isSafeInteger(run.tick)||run.tick<=0||run.tick%(ENDLESS.cycleSeconds*60)!==0)return false;
  run.eliteMilestones=[];
  return true;
}

// Core calls this just before an Infini kill emits its drop (and, for an elite, its chest).
// Compression is rare: a 64×44 world has at most 2,816 occupied tile buckets. Keep the first
// existing world point rather than moving samples to an averaged or fabricated position.
// Chests have an explicit oldest-first expiry only when another chest is about to be created.
export function boundEndlessLoot(run,willDropChest=false) {
  if(!isEndless(run.missionId))return false;
  let changed=false;
  if(run.drops.length>=ENDLESS.dropCap){
    const cells=new Map();
    for(const orb of run.drops){
      const key=Math.floor(orb.x/32)+","+Math.floor(orb.y/32),first=cells.get(key);
      if(first)first.xp+=orb.xp;
      else cells.set(key,{...orb});
    }
    run.drops=[...cells.values()];changed=true;
  }
  if(willDropChest && run.chests.length>=ENDLESS.chestCap){
    run.chests.splice(0,run.chests.length-ENDLESS.chestCap+1);changed=true;
  }
  return changed;
}
