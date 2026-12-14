// Explicit received views of the original floor shutter and cargo pallet.
// Both images already contain their camera projection. The shutter remains
// in the ground pass; only the freight body joins the actor depth queue.
import {individualSpriteDefinition,loadIndividualSprite,individualSpriteReady,
  individualSpriteGeometry,drawIndividualResource} from "./individual-sprites-v145.mjs";
import {contextProjection} from "./mission-projection.mjs";

const SUBJECTS=Object.freeze({
  prop_containment_vent:{states:["open","closed"],use:"authored_floor_prop_state"},
  prop_freight_stack:{states:["fixed"],use:"authored_static_obstacle"}
});
const pair=value=>Array.isArray(value)&&value.length===2&&value.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
export const environmentPropId=(subject,state)=>Object.hasOwn(SUBJECTS,subject)&&SUBJECTS[subject].states.includes(state)
  ?subject+"__three_quarter_"+(subject==="prop_freight_stack"?"south":state):null;

export function environmentPropGeometry(entry,image,subject,state){
  const id=environmentPropId(subject,state),w=image?.naturalWidth,h=image?.naturalHeight;
  if(!id||entry?.id!==id||entry.subjectId!==subject||entry.propState!==state||
    entry.category!=="prop"||entry.displayOnly||entry.projection!=="three-quarter"||
    entry.projectionDefault!==false||entry.mirrorSafe!==false||entry.facing!=="south"||
    entry.runtimeUse!==SUBJECTS[subject].use||!Array.isArray(entry.directionCoverage)||
    !entry.directionCoverage.includes("south_authored")||!pair(entry.anchor)||
    !Number.isFinite(entry.drawWidth)||entry.drawWidth<=0||!(w>0&&h>0)||
    !Array.isArray(entry.dimensions)||entry.dimensions.length!==2||entry.dimensions[0]!==w||entry.dimensions[1]!==h)return null;
  const b=entry.alphaBounds32;
  if(!Array.isArray(b)||b.length!==4||b.some(n=>!Number.isInteger(n))||
    b[0]<0||b[1]<0||b[2]>w||b[3]>h||b[0]>=b[2]||b[1]>=b[3])return null;
  const geometry=individualSpriteGeometry(entry,image,{width:entry.drawWidth});
  return geometry?{...geometry,bounds:{left:geometry.left+geometry.width*b[0]/w,
    top:geometry.top+geometry.height*b[1]/h,right:geometry.left+geometry.width*b[2]/w,
    bottom:geometry.top+geometry.height*b[3]/h}}:null;
}

export function environmentPropArtwork(ctx,subject,state){
  if(contextProjection(ctx)!=="three-quarter")return null;
  const id=environmentPropId(subject,state),entry=id&&individualSpriteDefinition(id);
  if(!entry)return null;
  const resource=loadIndividualSprite(id);
  if(!individualSpriteReady(resource))return null;
  const geometry=environmentPropGeometry(entry,resource.image,subject,state);
  return geometry?{...geometry,resource}:null;
}

export function drawEnvironmentProp(ctx,art,x,y){
  return drawIndividualResource(ctx,art.resource,{x,y,width:art.width});
}
