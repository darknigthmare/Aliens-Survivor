// Presentation-only attachments for individual NPC artwork. Source dimensions
// and alpha bounds describe the unmodified PNG; drawWidth belongs to the
// selected oblique entry, while anchor identifies the shared ground support.
import {individualSpriteForHeading,loadIndividualSprite,individualSpriteReady,
  individualSpriteGeometry,drawIndividualResource} from "./individual-sprites-v145.mjs";
import {contextProjection,groundScale} from "./mission-projection.mjs";

export function npcObliqueGeometry(entry,image){
  if(entry?.projection!=="three-quarter"||entry.category!=="npc"||entry.displayOnly||
     !Number.isFinite(entry.drawWidth)||entry.drawWidth<=0||!Array.isArray(entry.anchor)||entry.anchor.length!==2)return null;
  const geometry=individualSpriteGeometry(entry,image,{width:entry.drawWidth});
  if(!geometry)return null;
  const [w,h]=[image.naturalWidth,image.naturalHeight],bounds=entry.alphaBounds32;
  if(!Array.isArray(bounds)||bounds.length!==4||bounds.some(n=>!Number.isFinite(n))||
     bounds[0]<0||bounds[1]<0||bounds[2]>w||bounds[3]>h||bounds[0]>=bounds[2]||bounds[1]>=bounds[3])return null;
  return {...geometry,bounds:{left:geometry.left+geometry.width*bounds[0]/w,
    top:geometry.top+geometry.height*bounds[1]/h,right:geometry.left+geometry.width*bounds[2]/w,
    bottom:geometry.top+geometry.height*bounds[3]/h}};
}

export function npcObliqueArtwork(ctx,subject,heading=0){
  if(contextProjection(ctx)!=="three-quarter")return null;
  const entry=individualSpriteForHeading(subject,"three-quarter",heading);
  if(!entry)return null;
  const resource=loadIndividualSprite(entry.id);
  if(!individualSpriteReady(resource))return null;
  const geometry=npcObliqueGeometry(entry,resource.image);
  return geometry?{...geometry,resource,heading,verticalScale:groundScale("three-quarter")}:null;
}

export function drawNpcObliqueBody(ctx,art){
  return drawIndividualResource(ctx,art.resource,{width:art.width,heading:art.heading});
}

// NPC mission coordinates already use screen pixels on X. Counter-project Y
// so the text and gauge retain their height; keep the outermost UI edge eight
// pixels above the measured opaque silhouette. The interaction ring stays on
// the ground and is drawn by the caller, before the body.
export function npcReadoutLayout(art,gauge){
  const bottom=art.bounds.top-8;
  if(!gauge)return {labelY:bottom-3,gauge:null};
  const width=Math.max(gauge.largeur,Math.ceil(art.bounds.right-art.bounds.left)+8),y=bottom-gauge.hauteur-2;
  return {labelY:y-9,gauge:{...gauge,largeur:width,x:-width/2,y}};
}

export function drawNpcReadout(ctx,art,x,y,label,gauge){
  const layout=npcReadoutLayout(art,gauge);
  ctx.save();ctx.translate(x,y);ctx.scale(1,1/art.verticalScale);
  ctx.font="9px monospace";ctx.textAlign="center";ctx.textBaseline="alphabetic";
  const width=ctx.measureText(label).width+8;
  ctx.fillStyle="#061214ee";ctx.fillRect(-width/2,layout.labelY-10,width,13);
  ctx.fillStyle="#e8eef2";ctx.fillText(label,0,layout.labelY);
  if(layout.gauge){
    const j=layout.gauge;
    ctx.fillStyle="#05080a";ctx.fillRect(j.x-1,j.y-1,j.largeur+2,j.hauteur+2);
    ctx.fillStyle="#3a2422";ctx.fillRect(j.x,j.y,j.largeur,j.hauteur);
    ctx.fillStyle=j.couleur;ctx.fillRect(j.x,j.y,Math.round(j.largeur*j.ratio),j.hauteur);
    ctx.strokeStyle="#e8eef2";ctx.lineWidth=1;ctx.strokeRect(j.x-1.5,j.y-1.5,j.largeur+3,j.hauteur+3);
  }
  ctx.restore();
}
