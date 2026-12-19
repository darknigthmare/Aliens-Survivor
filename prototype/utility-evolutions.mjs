// Original field protocols, bible 07 §3. No film statistic or new visual asset.
export const UTILITY_EVOLUTIONS=Object.freeze({empTargets:5,empJump:160,shieldTicks:120,effectTicks:20,effectsCap:300});
export const utilityEvolutionText=id=>id==="weapon_em_pulse"?"Chaîne de 5 synthétiques au maximum, sauts de 160 px bloqués par les murs ; aucun dégât.":
  id==="weapon_acid_neutralizer"?"Après une purge réussie : 2 s d’immunité aux flaques et projectiles acides.":"";
export const isEmpTarget=e=>!e.dead&&e.hp>0&&(e.type==="security_synth"||e.family==="synthetic");
export const isAcidShot=shot=>shot.kind===undefined||shot.kind==="gland_acid";
export const acidShieldActive=run=>(run.acidShieldUntil??0)>run.tick;
export function expireUtilityState(run){if((run.acidShieldUntil??0)<=run.tick)run.acidShieldUntil=0;}
export const hasEvolvedUtility=(run,id)=>run.weaponId===id?run.evolved:!!run.supportWeapons?.some(w=>w.weaponId===id&&w.evolved);
export function validAcidShield(run){
  const until=run.acidShieldUntil;
  return Number.isSafeInteger(until)&&until>=0&&(until===0||
    until>run.tick&&until<=run.tick+UTILITY_EVOLUTIONS.shieldTicks&&hasEvolvedUtility(run,"weapon_acid_neutralizer"));
}
export function empChain(enemies,first,visible){
  if(!first||!isEmpTarget(first))return [];
  const chain=[first],seen=new Set([first]);
  while(chain.length<UTILITY_EVOLUTIONS.empTargets){
    const previous=chain.at(-1);let next=null,best=Infinity;
    for(const e of enemies){
      if(seen.has(e)||!isEmpTarget(e))continue;
      const d=Math.hypot(e.x-previous.x,e.y-previous.y);
      if(d>UTILITY_EVOLUTIONS.empJump||d>best||d===best&&next&&e.id>=next.id||!visible(previous,e))continue;
      next=e;best=d;
    }
    if(!next)break;chain.push(next);seen.add(next);
  }
  return chain;
}
export function addUtilityEffect(run,effect){
  if(run.effects.length>=UTILITY_EVOLUTIONS.effectsCap)return false;
  run.effects.push(effect);return true;
}
