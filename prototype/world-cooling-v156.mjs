// One film-miniature cooling facade placed on the existing processor footprint.
// Its placement and scale are gameplay presentation, not a measured plant plan.
import {contextProjection,groundScale} from "./mission-projection.mjs";
import {drawIndividualSprite,individualSpriteForView,loadIndividualSprite,individualSpriteReady} from "./individual-sprites-v145.mjs";

export const COOLING_SUBJECT="prop_aps_cooling_tower";
export const isProcessorCooling=p=>p?.artSubject===COOLING_SUBJECT;

export function coolingTowerLayout(p,projection="topdown"){
  if(!isProcessorCooling(p)||projection!=="three-quarter"||!(p.w>0&&p.h>0))return null;
  const entry=individualSpriteForView(COOLING_SUBJECT,projection);
  if(!entry?.dimensions)return null;
  const width=p.w*.88,height=width*entry.dimensions[1]/entry.dimensions[0];
  const x=p.x,y=p.y+p.h*.30,vertical=groundScale(projection);
  return {entry,width,height,x,y,depth:p.y+p.h/2,
    bounds:{x:x-width*entry.anchor[0],y:y-height*entry.anchor[1]/vertical,w:width,h:height/vertical}};
}

export function coolingTowerVisible(p,c,projection="three-quarter"){
  const b=coolingTowerLayout(p,projection)?.bounds;
  return !!b&&b.x+b.w>=c.x&&b.y+b.h>=c.y&&b.x<=c.x+c.w&&b.y<=c.y+c.h;
}

export function coolingTowerReady(p,projection){
  const layout=coolingTowerLayout(p,projection);
  return !!layout&&individualSpriteReady(loadIndividualSprite(layout.entry.id));
}

export function drawProcessorCooling(ctx,p){
  const layout=coolingTowerLayout(p,contextProjection(ctx));
  if(!layout)return false;
  return drawIndividualSprite(ctx,COOLING_SUBJECT,{x:layout.x,y:layout.y,width:layout.width,heading:Math.PI/2});
}
