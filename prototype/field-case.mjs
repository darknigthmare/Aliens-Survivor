import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {equipmentPropArtwork,drawEquipmentProp,drawEquipmentPropGauge} from "./interactive-prop-art-v165.mjs";
export const dressingRadius = 48;
const dressingTicks = 60;
const treatment = 4;
const maxKitRank = 3;
export const fieldCaseCapacity = rank => 24 + (rank - 1) * 12;
export const carriesFieldCase = missionId => missionId === "mission_extract" || missionId === "mission_salvage" || missionId === "mission_survival" || missionId === "mission_survival_derelict" || missionId === "mission_survival_apc" || missionId === "mission_survival_endless" || missionId === "mission_hunt_lv426" || FILM_MISSIONS.includes(missionId);
export const newFieldCase = () => ({rank:1, reserve:fieldCaseCapacity(1), site:null});

export function withinCaseReach(player, site, visible) {
  return Math.hypot(player.x - site.x, player.y - site.y) <= dressingRadius && visible(player,site);
}

export function useFieldCase(run, canPlace, visible) {
  const kit = run.fieldCase;
  if (!kit || run.paused || run.state !== "run") return false;
  if (kit.site) {
    if (!withinCaseReach(run.p,kit.site,visible)) return false;
    kit.site = null;
  } else {
    if (!kit.reserve || !canPlace(run.p)) return false;
    kit.site = {x:run.p.x,y:run.p.y,openedAt:run.tick,progress:0};
  }
  return true;
}

export function treatAtCase(run, visible) {
  const kit = run.fieldCase, site = kit?.site, player = run.p;
  if (!site) return;
  if (!kit.reserve || player.hp >= player.maxHp || !withinCaseReach(player,site,visible)) {
    site.progress = 0;
    return;
  }
  if (++site.progress < dressingTicks) return;
  const dose = Math.min(treatment, kit.reserve, player.maxHp - player.hp);
  player.hp += dose;
  kit.reserve -= Math.ceil(dose);
  site.progress = 0;
}

export function fieldCaseOffer(kit, level) {
  if (!kit) return null;
  if (!kit.reserve) return "medical:refill";
  if (kit.rank < maxKitRank && level % 3 === 0) return "medical:capacity";
  return null;
}

export function replenishFieldCase(kit,id) {
  if (!kit) return false;
  if (id === "medical:capacity" && kit.rank < maxKitRank) {
    kit.reserve += fieldCaseCapacity(kit.rank+1) - fieldCaseCapacity(kit.rank);
    kit.rank++;
    return true;
  }
  if (id !== "medical:refill" || kit.reserve !== 0) return false;
  kit.reserve = fieldCaseCapacity(kit.rank);
  return true;
}

export function validFieldCase(kit,tick,canPlace) {
  if (!kit || !Number.isInteger(kit.rank) || kit.rank < 1 || kit.rank > maxKitRank ||
      !Number.isInteger(kit.reserve) || kit.reserve < 0 || kit.reserve > fieldCaseCapacity(kit.rank)) return false;
  const site = kit.site;
  return site === null || Boolean(site && Number.isFinite(site.x) && Number.isFinite(site.y) && canPlace(site) &&
    Number.isSafeInteger(site.openedAt) && site.openedAt >= 0 && site.openedAt <= tick &&
    Number.isInteger(site.progress) && site.progress >= 0 && site.progress < dressingTicks);
}

export function loadFieldCaseArt() {
  const art = {};
  for (const pose of ["closed","open"]) {
    const img = new Image();
    img.src = new URL(`../assets/equipment/field_case/${pose}.png`,import.meta.url);
    art[pose] = img;
  }
  return art;
}

export function drawFieldCase(ctx,kit,tick,art,paintActor,paintOverlay) {
  if (!kit.site) return;
  const {x,y,openedAt,progress} = kit.site;
  const state=kit.reserve && tick-openedAt >= 18 ? "open" : "closed",img=art[state];
  const authored=equipmentPropArtwork(ctx,"prop_field_case",state);
  ctx.save();
  if (kit.reserve) {
    ctx.strokeStyle = "#a9dfd768";
    ctx.setLineDash([4,7]);
    ctx.beginPath(); ctx.arc(x,y,dressingRadius,0,2*Math.PI); ctx.stroke();
    ctx.setLineDash([]);
  }
  if(authored){
    const draw=()=>drawEquipmentProp(ctx,authored,x,y);
    if(paintActor)paintActor(y,draw);else draw();
  }else if (img.naturalWidth) ctx.drawImage(img,x-18,y-24,36,29);
  if (progress) {
    if(authored){
      const draw=()=>drawEquipmentPropGauge(ctx,authored,x,y,progress/dressingTicks);
      if(paintOverlay)paintOverlay(draw);else draw();
    }else{
      ctx.fillStyle = "#112527"; ctx.fillRect(x-13,y+9,26,3);
      ctx.fillStyle = "#99efda"; ctx.fillRect(x-13,y+9,26*progress/dressingTicks,3);
    }
  }
  ctx.restore();
  return authored??undefined;
}
