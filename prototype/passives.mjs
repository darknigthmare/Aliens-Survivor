// BL-COH-56/57, bible 07 §4. Original build rules; no claim about film equipment.
// Pure helpers: no core import, so sensors/parasites can share the same bounded effects.
export const PASSIVE_RULES=Object.freeze({maxRank:5,recoveryQuietTicks:180,terrainRadius:120,ricochetLimit:1});
export const GENERAL_PASSIVES=Object.freeze([
  {id:"passive_damage",label:"Puissance",per:.06},
  {id:"passive_mobility",label:"Mobilité",per:.05},
  {id:"passive_pickup",label:"Ramassage",per:.2},
  {id:"passive_mentorship",label:"Mentorat",per:.05},
  {id:"passive_endurance",label:"Endurance",per:10},
  {id:"passive_recovery",label:"Récupération",per:.2},
  {id:"passive_awareness",label:"Vigilance",per:18},
  {id:"passive_composure",label:"Sang-froid",per:.1},
  {id:"passive_adrenaline",label:"Adrénaline",per:.04},
  {id:"passive_terrain",label:"Terrain défensif",per:.05},
  {id:"passive_ricochet",label:"Déviation",per:.05},
  {id:"passive_firstaid",label:"Secourisme",per:.1},
  {id:"passive_second_wind",label:"Second souffle de terrain",per:0}
].map(Object.freeze));
export const GENERAL_PASSIVE_IDS=Object.freeze(GENERAL_PASSIVES.map(d=>d.id));
export const boundedRank=value=>Number.isInteger(value)?Math.max(0,Math.min(PASSIVE_RULES.maxRank,value)):0;
export const generalRank=(run,id)=>boundedRank(run.extraPassives?.[id]??0);
export const generalDamageFactor=run=>1+.06*generalRank(run,"passive_damage");
export const mentorshipFactor=run=>1+.05*generalRank(run,"passive_mentorship");
export const pickupFactor=run=>1+.2*generalRank(run,"passive_pickup");
export const enduranceBonus=run=>10*generalRank(run,"passive_endurance");
export const awarenessTicks=run=>18*generalRank(run,"passive_awareness");
export const composureFactor=run=>1-.1*generalRank(run,"passive_composure");
export const adrenalineBonus=run=>run.p.hp>0&&run.p.hp<run.p.maxHp*.3?.04*generalRank(run,"passive_adrenaline"):0;
export const mobilityFactor=run=>(1+.05*generalRank(run,"passive_mobility"))*(1+adrenalineBonus(run));
export const generalIntervalFactor=run=>1/(1+adrenalineBonus(run));
export const firstaidFactor=run=>1+.1*generalRank(run,"passive_firstaid");
export const healingAmount=(run,base)=>Math.max(0,base)*firstaidFactor(run);
export const precisionRangeFactor=rank=>1+.08*boundedRank(rank);
export const precisionPierce=rank=>boundedRank(rank)>=3?1:0;
export const stabilizerSpreadFactor=rank=>1-.1*boundedRank(rank);
export const tacticalCharges=rank=>Math.floor(boundedRank(rank)/2);
export const logisticsReloadFactor=rank=>1-.08*boundedRank(rank);
export const logisticsCrateFactor=rank=>1+.05*boundedRank(rank);
export const ricochetChance=run=>.05*generalRank(run,"passive_ricochet");
export const initialPassiveState=(lastDamageAt=-1,secondWindUsed=false)=>({lastDamageAt,secondWindUsed});
export function validPassiveState(v,tick) {
  return !!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).sort().join()==="lastDamageAt,secondWindUsed"
    &&Number.isSafeInteger(v.lastDamageAt)&&v.lastDamageAt>=-1&&v.lastDamageAt<=tick&&typeof v.secondWindUsed==="boolean";
}
export function recoveryPerTick(run) {
  if(run.p.hp<=0||run.p.hp>=run.p.maxHp||!run.passiveState)return 0;
  if(run.passiveState.lastDamageAt>=0&&run.tick-run.passiveState.lastDamageAt<PASSIVE_RULES.recoveryQuietTicks)return 0;
  return .2*generalRank(run,"passive_recovery")/60;
}
export function defensiveTerrainFactor(run,enemy) {
  const rank=generalRank(run,"passive_terrain");
  if(!rank||enemy.type==="elite"||enemy.type==="queen"||enemy.finalElite===true)return 1;
  const close=point=>Math.hypot(point.x-enemy.x,point.y-enemy.y)<=PASSIVE_RULES.terrainRadius;
  const active=(run.sentries??[]).some(t=>t.ammo>0&&t.expires>run.tick&&close(t))
    ||(run.mines??[]).some(m=>m.armAt<=run.tick&&m.until>run.tick&&close(m));
  return active?1-.05*rank:1; // overlapping deployments never multiply the slowdown
}
const percent=n=>Math.round(n*100)+" %";
export function passiveEffectText(id,rank) {
  const n=boundedRank(rank);
  switch(id) {
    case "passive_damage":return "+"+percent(.06*n)+" dégâts";
    case "passive_mobility":return "+"+percent(.05*n)+" vitesse";
    case "passive_pickup":return "+"+percent(.2*n)+" rayon de ramassage";
    case "passive_mentorship":return "+"+percent(.05*n)+" XP";
    case "passive_endurance":return "+"+(10*n)+" PV max";
    case "passive_recovery":return "+"+(.2*n).toLocaleString("fr-FR")+" PV/s après 3 s sans blessure";
    case "passive_awareness":return "+"+(.3*n).toLocaleString("fr-FR")+" s d’annonce des conduits";
    case "passive_composure":return "−"+percent(.1*n)+" durée des immobilisations";
    case "passive_adrenaline":return "+"+percent(.04*n)+" vitesse et cadence sous 30 % PV";
    case "passive_terrain":return "−"+percent(.05*n)+" vitesse près des déployables (120 px, hors boss)";
    case "passive_ricochet":return percent(.05*n)+" de rebond sur mur, une fois par projectile balistique";
    case "passive_firstaid":return "+"+percent(.1*n)+" soins reçus";
    case "passive_second_wind":return n===5?"1 relevé à 30 % PV par partie":"Relevé à 30 % PV au rang 5 (actuel "+n+"/5)";
    case "passive_precision":return "+"+percent(.08*n)+" portée des armes liées, +"+precisionPierce(n)+" pénétration (rang 3)";
    case "passive_stabilizer":return "−"+percent(.1*n)+" dispersion M56, +"+(n>=3?1:0)+" cible alternée (rang 3)";
    case "passive_magazine":return "+"+tacticalCharges(n)+" capacité de chargeur ; munitions au prochain rechargement";
    case "passive_logistics":return "−"+percent(.08*n)+" recharge des soutiens, +"+percent(.05*n)+" chance relative de caisse";
    case "passive_circuits":return "+"+percent(.1*n)+" durée et cadence des sentinelles"+(n===5?" ; 3 instances max":" ; 2 instances max")+(n>=3?" ; protégées de l’acide":" ; protection acide au rang 3");
    default:return null;
  }
}
