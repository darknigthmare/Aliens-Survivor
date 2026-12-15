// A presentation layer for the surveyed Hadley uplink footprint. The miniature
// constrains the design, not an official full-size height or a calibrated camera.
import {contextProjection,groundScale} from "./mission-projection.mjs";
import {drawIndividualSprite,individualSpriteForView,loadIndividualSprite,individualSpriteReady} from "./individual-sprites-v145.mjs";

export const UPLINK_SUBJECT="prop_hadley_uplink";
export const isHadleyUplink=p=>p?.artSubject===UPLINK_SUBJECT;

export function uplinkLayout(p,projection="topdown"){
  if(!isHadleyUplink(p)||!(p.w>0&&p.h>0))return null;
  const entry=individualSpriteForView(UPLINK_SUBJECT,projection);
  if(!entry?.dimensions)return null;
  const aspect=entry.dimensions[1]/entry.dimensions[0];
  const width=projection==="three-quarter"?p.w:Math.min(p.w,p.h/aspect);
  const height=width*aspect,vertical=groundScale(projection);
  return {entry,width,height,x:p.x,y:p.y,
    bounds:{x:p.x-width*entry.anchor[0],y:p.y-height*entry.anchor[1]/vertical,w:width,h:height/vertical}};
}

export function uplinkVisible(p,c,projection="topdown"){
  const b=uplinkLayout(p,projection)?.bounds;
  if(!b)return false;
  return b.x+b.w>=c.x&&b.y+b.h>=c.y&&b.x<=c.x+c.w&&b.y<=c.y+c.h;
}

export function uplinkReady(p,projection){
  const layout=uplinkLayout(p,projection);
  return !!layout&&individualSpriteReady(loadIndividualSprite(layout.entry.id));
}

export function drawHadleyUplink(ctx,p){
  const layout=uplinkLayout(p,contextProjection(ctx));
  if(!layout)return false;
  return drawIndividualSprite(ctx,UPLINK_SUBJECT,{x:p.x,y:p.y,width:layout.width,heading:Math.PI/2});
}
