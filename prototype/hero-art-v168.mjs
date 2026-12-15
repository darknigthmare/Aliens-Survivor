// Two authored hero flanks are a presentation of one existing starting kit,
// not a general body/weapon rig. Other loadouts retain their historical art.
import {contextProjection} from "./mission-projection.mjs";

export const HERO_LOADOUTS_V168 = Object.freeze({
  class_tech:Object.freeze({weaponId:"weapon_mines",presentation:"deployed"}),
  arch_ship_armorer:Object.freeze({weaponId:"weapon_m41a",presentation:"baked"})
});

const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
const uv=value=>Array.isArray(value)&&value.length===2&&value.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
const headingOf=run=>finite(run?.p?.marineHeading,finite(run?.p?.angle,0));
const flankOf=heading=>Math.cos(finite(heading,0)) < -1e-8 ? "west" : "east";

function eligible(entry,subject,kit){
  if(entry?.category!=="hero"||entry.subjectId!==subject||entry.displayOnly||
     entry.projection!=="three-quarter"||entry.runtimeUse!=="authored_hero_loadout"||
     entry.heroWeaponId!==kit.weaponId||entry.weaponPresentation!==kit.presentation||
     entry.mirrorSafe!==false||!["east","west"].includes(entry.facing)||
     !Array.isArray(entry.directionCoverage)||!entry.directionCoverage.includes(entry.facing+"_authored")||
     !uv(entry.anchor)||!Number.isFinite(entry.drawWidth)||entry.drawWidth<=0)return false;
  if(entry.facing==="west"?entry.projectionDefault!==false:entry.projectionDefault===false)return false;
  // An armed full body may not load without its visual muzzle attachment:
  // the old dorsal socket would put the flash near the new body's feet.
  return kit.presentation!=="baked"||(uv(entry.muzzleUV)&&Number.isFinite(entry.barrelAngle)&&
    Math.cos(entry.barrelAngle)*(entry.facing==="east"?1:-1)>0);
}

export function createHeroLoadoutArt(registry,{load,ready,drawResource,headingForRun=headingOf},loadouts=HERO_LOADOUTS_V168){
  const views=new Map();
  for(const entry of Object.values(registry)){
    const subject=entry?.subjectId,kit=Object.hasOwn(loadouts,subject)?loadouts[subject]:null;
    if(kit&&eligible(entry,subject,kit))views.set(subject+":"+entry.facing,entry);
  }
  function definition(run,projection,heading=headingForRun(run)){
    const kit=Object.hasOwn(loadouts,run?.crewId)?loadouts[run.crewId]:null;
    if(projection!=="three-quarter"||!run?.p||!kit||run.weaponId!==kit.weaponId)return null;
    return views.get(run.crewId+":"+flankOf(heading))??null;
  }
  function artwork(ctx,run,heading=headingForRun(run)){
    const entry=definition(run,contextProjection(ctx),heading);
    if(!entry)return null;
    const resource=load(entry.id);
    return ready(resource)?{entry,resource,heading}:null;
  }
  return Object.freeze({
    definition,
    artwork,
    draw(ctx,run){
      const art=artwork(ctx,run);
      return art?drawResource(ctx,art.resource,{x:run.p.x,y:run.p.y,heading:art.heading,width:art.entry.drawWidth}):false;
    },
    handlesWeapon(ctx,run){
      // The matched weapon is already painted into its body, or the mines stay
      // on the ground. A pending/failed body cannot suppress the old fallback.
      return !!artwork(ctx,run);
    },
    muzzle(ctx,run,cue){
      if(cue?.id!=="pulse"||cue.emitter?.kind!=="player_primary"||
         cue.emitter.crewId!==run?.crewId||cue.emitter.weaponId!=="weapon_m41a"||!Number.isFinite(cue.angle))return null;
      const current=artwork(ctx,run),art=artwork(ctx,run,cue.angle);
      if(!current||!art||art.entry.weaponPresentation!=="baked")return null;
      // Short-lived flash/smoke stay at the emitted world's point and flank.
      // Turning or moving the player later must not move an old shot cue.
      const {entry,resource}=art,width=entry.drawWidth,height=width*resource.image.naturalHeight/resource.image.naturalWidth;
      return {x:width*(entry.muzzleUV[0]-entry.anchor[0]),y:height*(entry.muzzleUV[1]-entry.anchor[1]),angle:entry.barrelAngle};
    }
  });
}
