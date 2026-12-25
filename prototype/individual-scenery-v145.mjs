// Static art only. Positions follow the existing collision plan; no RNG or save mutation.
import {drawIndividualSprite,loadIndividualSprite,individualSpriteReady,individualSpriteDefinition,individualSpriteForView} from "./individual-sprites-v145.mjs";
import {contextProjection} from "./mission-projection.mjs";
import {imagesSolsV170} from "./textures-v170.mjs";

const TILE=32;
const TERRAIN_IDS=Object.freeze(["prop_derelict_floor","prop_derelict_wall","prop_engineer_floor","prop_engineer_pillar","prop_engineer_niche"]);
// TerrainCache watches image load/error revisions, including while the camera is stationary.
export const individualTerrainImages=state=>state?.quartiers?[...TERRAIN_IDS.map(id=>loadIndividualSprite(id)?.image).filter(Boolean),...imagesSolsV170(state)]:[]; // v1.70 : textures et props générés du plan en cases

export function drawIndividualFloor(ctx,gram,x,y){
  const id=gram===6?"prop_derelict_floor":gram===7?"prop_engineer_floor":null;
  const resource=id&&loadIndividualSprite(id);
  if(!individualSpriteReady(resource))return false;
  // One authored texture spans several collision cells, so its ribs remain
  // readable instead of becoming a dense repeated pattern at 32 pixels.
  const period=gram===6?128:96, image=resource.image;
  const sx=((x%period)+period)%period/period*image.naturalWidth;
  const sy=((y%period)+period)%period/period*image.naturalHeight;
  ctx.drawImage(image,sx,sy,image.naturalWidth*TILE/period,image.naturalHeight*TILE/period,x,y,TILE,TILE);
  ctx.save();ctx.fillStyle=gram===6?"rgba(5,8,11,.38)":"rgba(5,8,11,.18)";ctx.fillRect(x,y,TILE,TILE);ctx.restore();
  return true;
}

export function drawIndividualWall(ctx,gram,x,y,edges){
  if(gram!==6&&gram!==7)return false;
  const rank=((edges&5)?x:y)/TILE;
  const id=gram===6?"prop_derelict_wall":rank%3===0?"prop_engineer_pillar":"prop_engineer_niche";
  // The dorsal texture may be ready while the selected camera has no authored
  // wall view. Return before painting the backing tile so the procedural wall
  // remains visible instead of reporting a successful, empty replacement.
  const entry=individualSpriteForView(id,contextProjection(ctx));
  if(!entry || entry.displayOnly || !individualSpriteReady(loadIndividualSprite(entry.id)))return false;
  ctx.save();ctx.beginPath();ctx.rect(x,y,TILE,TILE);ctx.clip();
  ctx.fillStyle=gram===6?"#0d0d10":"#08080a";ctx.fillRect(x,y,TILE,TILE);
  for(const [side,dx,dy,heading] of [[1,16,7,0],[2,25,16,Math.PI/2],[4,16,25,Math.PI],[8,7,16,-Math.PI/2]]){
    if(!(edges&side))continue;
    drawIndividualSprite(ctx,id,{x:x+dx,y:y+dy,heading,width:gram===6?36:28});
  }
  for(const [corner,neighbors,dx,dy,heading] of [[16,3,28,4,0],[32,6,28,28,Math.PI/2],[64,12,4,28,Math.PI],[128,9,4,4,-Math.PI/2]]){
    if((edges&corner)&&!(edges&neighbors))drawIndividualSprite(ctx,id,{x:x+dx,y:y+dy,heading,width:16});
  }
  ctx.restore();return true;
}

export function drawIndividualScenery(ctx,s){
  if(s?.quartiers?.lieu!=="derelict"||!s.terrain?.quartiers?.some(q=>q.id==="pilote"&&q.ouvert))return false;
  // The authored seat is the solid 3 × 3 block [113,24,3,3] (derelictFiche).
  return drawIndividualSprite(ctx,"prop_space_jockey",{x:114.5*TILE,y:25.5*TILE,width:112,heading:0});
}

export function attachIndividualBriefingArt(doc=typeof document==="undefined"?null:document){
  const paragraph=doc?.querySelector('[data-briefing="mission_survival_derelict"]');
  const entry=individualSpriteDefinition("prop_derelict_exterior");
  if(!paragraph||!entry?.src||paragraph.querySelector("img[data-individual-art]"))return false;
  const img=doc.createElement("img");
  img.dataset.individualArt="derelict";img.src=entry.src;img.alt="Le Derelict de LV-426";
  img.style.cssText="display:block;width:min(100%,420px);height:180px;object-fit:contain;margin:0 auto 12px";
  img.loading="lazy";paragraph.prepend(img);return true;
}
