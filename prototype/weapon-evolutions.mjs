// Original field protocols (bible07), not film weapons or certified visual effects.
export const EVOLUTION_LIMITS=Object.freeze({bullets:1500,zones:300,fireZones:12,fireRadius:22,fireLife:360,orbitZones:3,orbitRadius:65,orbitDamageRadius:18,orbitLife:330,lightRadius:120,fragmentCount:3,fragmentLife:24,fragmentSpeed:260});
const TAU=Math.PI*2;
export const nextEvolutionPulse=tick=>(Math.floor(tick/30)+1)*30;
export function orbitPosition(player,zone,tick) {
 const angle=zone.orbitPhase+(tick-zone.bornAt)*.035;
 return {x:player.x+Math.cos(angle)*zone.orbitRadius,y:player.y+Math.sin(angle)*zone.orbitRadius};
}
export function syncFlareOrbits(run,canPlace) {
 for(const zone of run.zones)if(zone.kind==='flare_orbit'){
  const position=orbitPosition(run.p,zone,run.tick);
  zone.x=position.x;zone.y=position.y;zone.active=canPlace(position);
 }
}
export function layFireWall(run,power,rank,heading,canPlace) {
 for(const side of [-1,0,1]){
  const x=run.p.x-Math.cos(heading)*42-Math.sin(heading)*side*28;
  const y=run.p.y-Math.sin(heading)*42+Math.cos(heading)*side*28;
  if(!canPlace({x,y}))continue;
  if(run.zones.filter(z=>z.kind==='fire').length>=EVOLUTION_LIMITS.fireZones)run.zones.splice(run.zones.findIndex(z=>z.kind==='fire'),1);
  if(run.zones.length>=EVOLUTION_LIMITS.zones)continue;
  run.zones.push({x,y,r:EVOLUTION_LIMITS.fireRadius,damage:Math.max(1,Math.ceil(power*.35)),until:run.tick+180+rank*30,nextTick:nextEvolutionPulse(run.tick),kind:'fire',lightRadius:100,sourceWeapon:'weapon_m240'});
 }
}
export function launchFlareOrbit(run,power,rank,canPlace) {
 if(run.zones.some(z=>z.kind==='flare_orbit')||run.zones.length+3>EVOLUTION_LIMITS.zones)return false;
 for(let k=0;k<3;k++){
  const zone={x:run.p.x,y:run.p.y,r:EVOLUTION_LIMITS.orbitDamageRadius,damage:power,until:run.tick+180+rank*30,nextTick:nextEvolutionPulse(run.tick),kind:'flare_orbit',lightRadius:EVOLUTION_LIMITS.lightRadius,orbitPhase:k*TAU/3,orbitRadius:EVOLUTION_LIMITS.orbitRadius,bornAt:run.tick,active:true};
  const point=orbitPosition(run.p,zone,run.tick);zone.x=point.x;zone.y=point.y;zone.active=canPlace(point);run.zones.push(zone);
 }
 return true;
}
// Last-target ID is weapon-local saved state: other weapons cannot advance its cycle.
export function nextSmartgunTarget(candidates,lastId,limit=3) {
 const three=candidates.slice(0,limit);
 if(!three.length)return null;
 const previous=three.findIndex(e=>e.id===lastId);
 return three[(previous+1)%three.length];
}
export function releaseFragments(run,parent) {
 if(parent.fragments!==EVOLUTION_LIMITS.fragmentCount)return;
 const heading=Math.atan2(parent.vy,parent.vx);
 for(let k=0;k<EVOLUTION_LIMITS.fragmentCount&&run.bullets.length<EVOLUTION_LIMITS.bullets;k++){
  const angle=heading+k*TAU/EVOLUTION_LIMITS.fragmentCount;
  run.bullets.push({x:parent.x,y:parent.y,vx:Math.cos(angle)*EVOLUTION_LIMITS.fragmentSpeed,vy:Math.sin(angle)*EVOLUTION_LIMITS.fragmentSpeed,damage:Math.max(1,Math.ceil(parent.damage*.2)),life:EVOLUTION_LIMITS.fragmentLife,kind:'fragment',...(parent.sourceWeapon?{sourceWeapon:parent.sourceWeapon}:{})});
 }
}

export function ballisticSlots(id,weapon,evolved) {
 if(id==='weapon_grenades')return evolved?3:1;
 if(id==='weapon_m41a')return evolved?3:1;
 if(['weapon_m240','weapon_flare','weapon_motion_tracker','weapon_em_pulse','weapon_acid_neutralizer','weapon_sentry','weapon_mines','weapon_apc_support'].includes(id))return 0;
 if(weapon.pattern==='spread')return weapon.pellets+(evolved?2:0);
 if(weapon.pattern==='burst')return weapon.burst+(evolved?1:0);
 if(['cone','melee','zone'].includes(weapon.pattern))return 0;
 return 1;
}
