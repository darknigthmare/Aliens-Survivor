// Explicit received views for the existing loose chest and field equipment.
// Rendering resources never add flags to the simulation or saved run.
import {individualSpriteDefinition,loadIndividualSprite,individualSpriteReady,
  individualSpriteGeometry,drawIndividualResource} from "./individual-sprites-v145.mjs";
import {contextProjection,groundScale} from "./mission-projection.mjs";
export {drawInteractivePropLabel as drawEquipmentPropLabel} from "./interactive-prop-art-v164.mjs";

const STATES=Object.freeze({prop_evolution_chest:["closed","open"],prop_field_case:["closed","open"]});
const pair=value=>Array.isArray(value)&&value.length===2&&value.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
export const equipmentPropId=(subject,state)=>Object.hasOwn(STATES,subject)&&STATES[subject].includes(state)
  ?subject+"__three_quarter_"+state:null;

export function equipmentPropGeometry(entry,image,subject,state){
  const id=equipmentPropId(subject,state),w=image?.naturalWidth,h=image?.naturalHeight;
  if(!id||entry?.id!==id||entry.subjectId!==subject||entry.propState!==state||
    entry.category!=="prop"||entry.displayOnly||entry.projection!=="three-quarter"||
    entry.projectionDefault!==false||entry.mirrorSafe!==false||entry.facing!=="south"||
    entry.runtimeUse!=="authored_interactive_prop_state"||!Array.isArray(entry.directionCoverage)||
    !entry.directionCoverage.includes("south_authored")||!pair(entry.anchor)||
    !Number.isFinite(entry.drawWidth)||entry.drawWidth<=0||!(w>0&&h>0)||
    !Array.isArray(entry.dimensions)||entry.dimensions.length!==2||entry.dimensions[0]!==w||entry.dimensions[1]!==h)return null;
  const b=entry.alphaBounds32;
  if(!Array.isArray(b)||b.length!==4||b.some(n=>!Number.isInteger(n))||
    b[0]<0||b[1]<0||b[2]>w||b[3]>h||b[0]>=b[2]||b[1]>=b[3])return null;
  const geometry=individualSpriteGeometry(entry,image,{width:entry.drawWidth});
  if(!geometry)return null;
  return {...geometry,bounds:{left:geometry.left+geometry.width*b[0]/w,
    top:geometry.top+geometry.height*b[1]/h,right:geometry.left+geometry.width*b[2]/w,
    bottom:geometry.top+geometry.height*b[3]/h}};
}

function readyEquipmentProp(subject,state){
  const id=equipmentPropId(subject,state),entry=id&&individualSpriteDefinition(id);
  if(!entry)return null;
  const resource=loadIndividualSprite(id);
  if(!individualSpriteReady(resource))return null;
  const geometry=equipmentPropGeometry(entry,resource.image,subject,state);
  return geometry?{...geometry,resource,verticalScale:groundScale("three-quarter")}:null;
}

export function equipmentPropArtwork(ctx,subject,state){
  return contextProjection(ctx)==="three-quarter"?readyEquipmentProp(subject,state):null;
}

export function drawEquipmentProp(ctx,art,x,y){
  return drawIndividualResource(ctx,art.resource,{x,y,width:art.width});
}

export function drawEquipmentPropGauge(ctx,art,x,y,progress){
  ctx.save();ctx.translate(x,y);ctx.scale(1,1/art.verticalScale);
  const top=art.bounds.bottom+7;
  ctx.fillStyle="#112527";ctx.fillRect(-13,top,26,3);
  ctx.fillStyle="#99efda";ctx.fillRect(-13,top,26*Math.max(0,Math.min(1,progress)),3);
  ctx.restore();
}

const previews=new WeakMap();
// The world keeps rendering behind the modal, but the opaque choice panel can
// cover the opened chest. This small, non-interactive preview shows that same
// received PNG while the actual saved pending choice exists.
export function updateEvolutionChestPreview(preview,run){
  if(!preview)return null;
  const art=run?.state==="upgrade"&&run.pendingChest?readyEquipmentProp("prop_evolution_chest","open"):null;
  if(!art){preview.hidden=true;return null;}
  const ctx=preview.getContext?.("2d");
  if(!ctx){preview.hidden=true;return null;}
  const image=art.resource.image,b=art.resource.entry.alphaBounds32,w=preview.width,h=preview.height;
  const previous=previews.get(preview);
  if(previous?.image!==image||previous.width!==w||previous.height!==h){
    ctx.clearRect(0,0,w,h);
    const scale=Math.min((w-12)/(b[2]-b[0]),(h-12)/(b[3]-b[1]));
    const x=(w-(b[2]-b[0])*scale)/2-b[0]*scale,y=(h-(b[3]-b[1])*scale)/2-b[1]*scale;
    ctx.drawImage(image,x,y,image.naturalWidth*scale,image.naturalHeight*scale);
    previews.set(preview,{image,width:w,height:h});
  }
  preview.hidden=false;return art;
}
