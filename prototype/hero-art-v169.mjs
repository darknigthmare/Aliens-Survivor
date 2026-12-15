// Add two existing operators to the same body/equipment contract. Their
// dedicated static artwork is eligible only with its painted primary weapon.
import {createHeroLoadoutArt as createLoadoutArt,HERO_LOADOUTS_V168} from "./hero-art-v168.mjs";
import {primaryMeleeHeading} from "./field-cues.mjs";

export const HERO_LOADOUTS_V169 = Object.freeze({
  ...HERO_LOADOUTS_V168,
  sergeant_apone:Object.freeze({weaponId:"weapon_m41a",presentation:"baked"}),
  arch_synth_2122:Object.freeze({weaponId:"weapon_cattle_prod",presentation:"baked_melee"})
});

function headingForRun(run){
  const attack=run?.crewId==="arch_synth_2122"&&run.weaponId==="weapon_cattle_prod"?primaryMeleeHeading(run):null;
  if(attack!==null)return attack;
  return Number.isFinite(run?.p?.marineHeading)?run.p.marineHeading:Number.isFinite(run?.p?.angle)?run.p.angle:0;
}

export const createHeroLoadoutArt=(registry,dependencies)=>createLoadoutArt(registry,{...dependencies,headingForRun},HERO_LOADOUTS_V169);
