// Authored architectural faces are separate from floor tiles. The fixed camera
// compresses only ground Y, so this batch supplies the visible south face; other
// normals and diagonal-only corners keep their existing low procedural caps.
import {individualSpriteDefinition,loadIndividualSprite,individualSpriteReady,
  individualSpriteGeometry,drawIndividualResource} from "./individual-sprites-v145.mjs";
import {contextProjection,groundScale} from "./mission-projection.mjs";

export const ARCHITECTURE_TILE=32;
export const ARCHITECTURE_FADE_ALPHA=.32;
export const architectureFaceId=subject=>subject+"__three_quarter_south";

export function architectureGeometry(entry,image){
  if(entry?.category!=="prop"||entry.displayOnly||entry.projection!=="three-quarter"||entry.facing!=="south"||
    entry.projectionDefault!==false||entry.mirrorSafe!==false||entry.runtimeUse!=="authored_architecture_face"||
    !Array.isArray(entry.wallEdges)||!entry.wallEdges.includes(4)||
    !Array.isArray(entry.directionCoverage)||!entry.directionCoverage.includes("south_authored"))return null;
  const span=entry.groundSpanUV,anchor=entry.anchor,w=image?.naturalWidth,h=image?.naturalHeight;
  if(!(w>0&&h>0)||!Array.isArray(span)||span.length!==2||span.some(p=>!Array.isArray(p)||p.length!==2||
    p.some(n=>!Number.isFinite(n)||n<0||n>1))||!Array.isArray(anchor)||anchor.length!==2)return null;
  const length=span[1][0]-span[0][0];if(!(length>0))return null;
  const width=ARCHITECTURE_TILE/length;
  if(!Number.isFinite(entry.drawWidth)||Math.abs(entry.drawWidth-width)>.01||
    anchor.some((v,i)=>!Number.isFinite(v)||Math.abs(v-(span[0][i]+span[1][i])/2)>1e-6)||
    width*h/w*Math.abs(span[1][1]-span[0][1])>.5)return null;
  const geometry=individualSpriteGeometry(entry,image,{width});if(!geometry)return null;
  const b=entry.alphaBounds32;
  if(!Array.isArray(b)||b.length!==4||b.some(n=>!Number.isFinite(n))||b[0]<0||b[1]<0||b[2]>w||b[3]>h||b[0]>=b[2]||b[1]>=b[3])return null;
  const bounds={left:Math.max(-ARCHITECTURE_TILE/2,geometry.left+width*b[0]/w),
    top:geometry.top+geometry.height*b[1]/h,
    right:Math.min(ARCHITECTURE_TILE/2,geometry.left+width*b[2]/w),
    bottom:Math.min(0,geometry.top+geometry.height*b[3]/h)};
  if(bounds.top>=bounds.bottom||bounds.left>=bounds.right)return null;
  return {...geometry,bounds,verticalScale:groundScale("three-quarter")};
}

export function architectureArtwork(subject){
  const id=architectureFaceId(subject),entry=individualSpriteDefinition(id);
  if(!entry||entry.subjectId!==subject)return null;
  const resource=loadIndividualSprite(id);if(!individualSpriteReady(resource))return null;
  const geometry=architectureGeometry(entry,resource.image);
  return geometry?{...geometry,resource}:null;
}

export function architectureInView(art,x,groundY,view){
  if(!view)return true;
  const cx=x+ARCHITECTURE_TILE/2,b=art.bounds;
  return cx+b.right>=view.x&&cx+b.left<=view.x+view.w&&
    groundY+b.bottom/art.verticalScale>=view.y&&groundY+b.top/art.verticalScale<=view.y+view.h;
}

// Only an overlapping player behind the wall lowers its opacity. The low
// collision cap remains visible underneath; no collision or state is changed.
export function architectureOpacity(art,player,x,groundY){
  if(!player||player.y>=groundY)return 1;
  const r=Number.isFinite(player.r)?player.r:10,cx=x+ARCHITECTURE_TILE/2,b=art.bounds;
  return player.x+r>=cx+b.left&&player.x-r<=cx+b.right&&
    (player.y+r-groundY)*art.verticalScale>=b.top&&
    (player.y-r-groundY)*art.verticalScale<=b.bottom?ARCHITECTURE_FADE_ALPHA:1;
}

export function drawArchitectureFace(ctx,art,x,groundY,opacity=1){
  if(contextProjection(ctx)!=="three-quarter"||!art||!individualSpriteReady(art.resource))return false;
  ctx.save();ctx.translate(x+ARCHITECTURE_TILE/2,groundY);
  // Clip laterally to this collision cell and below the measured support line,
  // never to its 32px height. Cornices cannot spill sideways across a doorway.
  ctx.beginPath();ctx.rect(-ARCHITECTURE_TILE/2,art.top/art.verticalScale,ARCHITECTURE_TILE,-art.top/art.verticalScale);ctx.clip();
  ctx.globalAlpha*=opacity;
  const painted=drawIndividualResource(ctx,art.resource,{width:art.width});ctx.restore();return painted;
}
