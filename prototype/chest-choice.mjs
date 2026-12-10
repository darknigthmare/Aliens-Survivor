// Original requisition rules, never film firearm specifications.
export const CHEST_REWARDS=Object.freeze({heal:25,credits:25,score:250,damageCap:10,bossCredits:50,chestCap:100});
export const newChestRewards=()=>({credits:0,damage:0,score:0,bosses:0});
export const validChestRewards=value=>!!value&&typeof value==="object"&&!Array.isArray(value)&&
  Object.keys(value).sort().join()==="bosses,credits,damage,score"&&Object.values(value).every(n=>Number.isSafeInteger(n)&&n>=0)&&value.damage<=CHEST_REWARDS.damageCap;
export function completeBuildRewards(rewards,creditsAllowed){
  return ["reward:heal",creditsAllowed?"reward:credits":"reward:score",rewards.damage<CHEST_REWARDS.damageCap?"reward:damage":creditsAllowed?"reward:score":"reward:ammo"];
}
export function chestChoicePage(eligible,page=0){return eligible.slice(page*3,page*3+3).map(id=>"evolve:"+id);}
