// Explicit state views supplement the historical hangar props. Their placement
// is presentation-only; the existing terminal/cache flags remain authoritative.
import {individualSpriteDefinition,loadIndividualSprite,individualSpriteReady,
  individualSpriteGeometry,drawIndividualResource} from "./individual-sprites-v145.mjs";
import {contextProjection,groundScale} from "./mission-projection.mjs";

const STATES=Object.freeze({prop_colony_relay:["standby","online"],prop_archive_case:["sealed","open"]});
const normalizedPair=value=>Array.isArray(value)&&value.length===2&&
  value.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
export const interactivePropId=(subject,state)=>Object.hasOwn(STATES,subject)&&STATES[subject].includes(state)?subject+"__three_quarter_"+state:null;

export function interactivePropGeometry(entry,image,subject,state){
  const id=interactivePropId(subject,state),w=image?.naturalWidth,h=image?.naturalHeight;
  if(!id||entry?.id!==id||entry.subjectId!==subject||entry.propState!==state||
    entry.category!=="prop"||entry.displayOnly||entry.projection!=="three-quarter"||
    entry.projectionDefault!==false||entry.mirrorSafe!==false||entry.facing!=="south"||
    entry.runtimeUse!=="authored_interactive_prop_state"||
    !Array.isArray(entry.directionCoverage)||!entry.directionCoverage.includes("south_authored")||!normalizedPair(entry.anchor)||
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

export function interactivePropArtwork(ctx,subject,state){
  if(contextProjection(ctx)!=="three-quarter")return null;
  const id=interactivePropId(subject,state),entry=id&&individualSpriteDefinition(id);
  if(!entry)return null;
  const resource=loadIndividualSprite(id);
  if(!individualSpriteReady(resource))return null;
  const geometry=interactivePropGeometry(entry,resource.image,subject,state);
  return geometry?{...geometry,resource,verticalScale:groundScale("three-quarter")}:null;
}

export function drawInteractivePropArtwork(ctx,art,x,y){
  return drawIndividualResource(ctx,art.resource,{x,y,width:art.width});
}

// Text is screen-upright and its backing ends eight pixels above the opaque
// silhouette. Call it in the overlay pass so later bodies cannot hide it.
export function drawInteractivePropLabel(ctx,art,x,y,label){
  const baseline=art.bounds.top-11;
  ctx.save();ctx.translate(x,y);ctx.scale(1,1/art.verticalScale);
  ctx.font="bold 10px monospace";ctx.textAlign="center";ctx.textBaseline="alphabetic";
  const width=ctx.measureText(label).width+8;
  ctx.fillStyle="#061214ee";ctx.fillRect(-width/2,baseline-10,width,13);
  ctx.fillStyle="#e1d4a0";ctx.fillText(label,0,baseline);
  ctx.restore();
}
