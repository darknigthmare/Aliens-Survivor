// Original risk/reward rules (bible22 §6), restricted to the existing rules missions.
// rules.alert is the immutable starting level used by signatures and score. No RNG here.
export const MAX_ALERT=5;
export const ALERT=Object.freeze({spawn:.12,enemyHp:.08,credits:.15,xp:.10,score:.2});
export const DYNAMIC_ALERT_MISSIONS=Object.freeze(['mission_survival','mission_survival_derelict','mission_survival_apc','mission_survival_endless','mission_extract']);
export const NOISY_OBJECTIVES=Object.freeze(['relay','cache:cache_infirmary','cache:cache_workshop','cache:cache_technical']);
const integer=n=>Number.isSafeInteger(n)&&n>=0;
export const initialAlert=run=>integer(run.rules?.alert)&&run.rules.alert<=MAX_ALERT?run.rules.alert:0;
export const supportsDynamicAlert=run=>DYNAMIC_ALERT_MISSIONS.includes(run.missionId)&&!!run.rules;
export const currentAlert=run=>supportsDynamicAlert(run)&&integer(run.alertState?.current)&&run.alertState.current<=MAX_ALERT?run.alertState.current:initialAlert(run);

// Existing credits formula, before victory/convoy/risk multipliers and flat chest bonuses.
// Each event checkpoints this monotone source total so later risk never reprices earlier rewards.
export const alertCreditBase=run=>Math.floor((run.stats?.tier??run.kills??0)/5)
  +(Number(!!run.terminal?.activated)+Number(!!run.bossDefeated))*50
  +Math.floor((run.tick??0)/3600)*10;
export const newAlertState=run=>supportsDynamicAlert(run)?{current:initialAlert(run),events:[]}:null;
const complete=(run,id)=>id==='relay'?run.terminal?.activated===true
  :run.cacheTerminals?.some(cache=>'cache:'+cache.id===id&&cache.claimed===true);

export function recordNoisyObjective(run,id) {
  if(!supportsDynamicAlert(run)||run.state!=='run'||run.paused||!NOISY_OBJECTIVES.includes(id)||!complete(run,id))return false;
  const state=run.alertState;
  if(!state||state.events.some(event=>event.id===id))return false;
  state.events.push({id,tick:run.tick,base:alertCreditBase(run)});
  state.current=Math.min(MAX_ALERT,initialAlert(run)+state.events.length);
  return true;
}

export function validAlertState(run) {
  const state=run.alertState;
  if(!supportsDynamicAlert(run))return state===null;
  if(!state||typeof state!=='object'||Array.isArray(state)||Object.keys(state).sort().join()!=='current,events')return false;
  if(!integer(state.current)||state.current>MAX_ALERT||!Array.isArray(state.events)||state.events.length>NOISY_OBJECTIVES.length
    ||state.current!==Math.min(MAX_ALERT,initialAlert(run)+state.events.length))return false;
  const ids=new Set();let tick=0,base=0;const finalBase=alertCreditBase(run);
  for(const event of state.events){
    if(!event||typeof event!=='object'||Array.isArray(event)||Object.keys(event).sort().join()!=='base,id,tick'
      ||!NOISY_OBJECTIVES.includes(event.id)||ids.has(event.id)||!complete(run,event.id)
      ||!integer(event.tick)||event.tick<tick||event.tick>run.tick
      ||!integer(event.base)||event.base<base||event.base>finalBase)return false;
    ids.add(event.id);tick=event.tick;base=event.base;
  }
  return true;
}

// Credit units weighted only by the additional risk active when their sources were acquired.
// Daily/Endless restrictions remain the responsibility of the existing settlement gate.
export function dynamicCreditUnits(run) {
  if(!supportsDynamicAlert(run)||!run.alertState?.events?.length)return 0;
  let units=0,base=0,level=initialAlert(run);const initial=level;
  for(const event of run.alertState.events){
    units+=Math.max(0,event.base-base)*(level-initial);base=event.base;level=Math.min(MAX_ALERT,level+1);
  }
  return units+Math.max(0,alertCreditBase(run)-base)*(level-initial);
}

// The historic engine represents health multipliers through resistance at impact. Freeze that
// factor per birth, preserving both old HP values and already wounded enemies across alert rises.
export const enemyBirthAlert=run=>currentAlert(run);
export const enemyBirthHpFactor=(run,enemy)=>1+ALERT.enemyHp*(enemy.alertAtBirth??initialAlert(run));
export const validEnemyBirthAlert=(run,enemy)=>enemy.alertAtBirth===undefined?!supportsDynamicAlert(run)
  :supportsDynamicAlert(run)&&integer(enemy.alertAtBirth)&&enemy.alertAtBirth>=initialAlert(run)&&enemy.alertAtBirth<=currentAlert(run);
export const alertSummary=run=>({initial:initialAlert(run),current:currentAlert(run),maximum:MAX_ALERT,
  objectives:run.alertState?.events?.length??0,spawn:1+ALERT.spawn*currentAlert(run),enemyHp:1+ALERT.enemyHp*currentAlert(run),xp:1+ALERT.xp*currentAlert(run),credits:1+ALERT.credits*currentAlert(run)});
