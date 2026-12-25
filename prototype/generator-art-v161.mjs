// Presentation-only geometry shared by the campaign and the district props.
// Metadata coordinates refer to the unmodified PNG canvas: anchor and light
// coordinates/radii are normalized, alphaBounds32 is measured in source pixels.
// A loading image never supplies an attachment point to a procedural fallback.
import {individualSpriteForView,loadIndividualSprite,individualSpriteReady,
  individualSpriteGeometry,drawIndividualResource} from "./individual-sprites-v145.mjs";
import {contextProjection,groundScale} from "./mission-projection.mjs";

const normalizedPair=value=>Array.isArray(value)&&value.length===2&&
  value.every(n=>Number.isFinite(n)&&n>=0&&n<=1);

export function generatorObliqueGeometry(entry,image,nominalWidth){
  if(entry?.projection!=="three-quarter"||entry.displayOnly||!normalizedPair(entry.anchor))return null;
  const width=nominalWidth*(Number.isFinite(entry.runtimeWidthScale)&&entry.runtimeWidthScale>0?entry.runtimeWidthScale:1);
  const geometry=individualSpriteGeometry(entry,image,{width});
  if(!geometry)return null;
  const [w,h]=[image.naturalWidth,image.naturalHeight],bounds=entry.alphaBounds32;
  if(!Array.isArray(bounds)||bounds.length!==4||bounds.some(n=>!Number.isFinite(n))||
     bounds[0]<0||bounds[1]<0||bounds[2]>w||bounds[3]>h||bounds[0]>=bounds[2]||bounds[1]>=bounds[3])return null;
  const {left,top,height}=geometry;
  const point=uv=>({x:left+width*uv[0],y:top+height*uv[1]});
  const light=normalizedPair(entry.statusLightUV)&&normalizedPair(entry.statusLightRadiiUV)&&
    entry.statusLightRadiiUV.every(n=>n>0)?{
      ...point(entry.statusLightUV),rx:width*entry.statusLightRadiiUV[0],ry:height*entry.statusLightRadiiUV[1]
    }:null;
  return {width,height,anchor:entry.anchor,light,
    bounds:{left:left+width*bounds[0]/w,top:top+height*bounds[1]/h,
      right:left+width*bounds[2]/w,bottom:top+height*bounds[3]/h}};
}

export function generatorObliqueArtwork(ctx,subject,nominalWidth){
  if(contextProjection(ctx)!=="three-quarter")return null;
  const entry=individualSpriteForView(subject,"three-quarter");
  if(!entry||entry.displayOnly)return null;
  const resource=loadIndividualSprite(entry.id);
  if(!individualSpriteReady(resource))return null;
  const geometry=generatorObliqueGeometry(entry,resource.image,nominalWidth);
  return geometry?{...geometry,resource,verticalScale:groundScale("three-quarter")}:null;
}

export function drawGeneratorArtwork(ctx,art,x=0,y=0){
  return drawIndividualResource(ctx,art.resource,{x,y,width:art.width});
}

export function drawGeneratorGlass(ctx,art,tint,pulse=1,x=0,y=0){
  if(!art.light)return;
  const light=art.light;
  ctx.save();ctx.translate(x,y);ctx.scale(1,1/art.verticalScale);
  ctx.fillStyle=tint;ctx.globalAlpha=.72*pulse;
  ctx.beginPath();ctx.ellipse(light.x,light.y,light.rx,light.ry,0,0,Math.PI*2);ctx.fill();
  ctx.restore();
}

// Return a ground-space Y for a screen-size label. The base health gauge ends
// seven screen pixels below its label origin; leave eight pixels to the image.
export function generatorLabelGroundY(art,scale,legacyY,labelBottom=7,gap=8){
  return Math.min(legacyY,art.bounds.top/art.verticalScale-(labelBottom+gap)/(scale*art.verticalScale));
}
