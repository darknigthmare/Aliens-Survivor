// The expedition and survival contracts share the same Rain figure and hip pivot.
export function loadRainSprites() {
  const frames = {};
  for (const pose of ["unarmed","f44aa","f44aa_fire","f44aa_reload","idle","walk_0","walk_1","walk_2","walk_3","walk_4","walk_5","walk_6","walk_7"]) {
    const image = new Image();
    image.src = new URL(`../assets/characters/rain_carradine/${pose}.png`,import.meta.url);
    frames[pose] = image;
  }
  return frames;
}

export function drawRainExplorer(ctx,sprites,{heading,travelHeading=heading,stride=0,walking=false,armed=false,firing=false,size=2.9}) {
  const legs = sprites[walking ? "walk_" + (Math.floor(stride)%8+8)%8 : "idle"];
  const torso = sprites[armed ? (firing ? "f44aa_fire" : "f44aa") : "unarmed"];
  if (!legs.complete || !legs.naturalWidth || !torso.complete || !torso.naturalWidth) return false;
  for (const [layer,angle] of [[legs,travelHeading],[torso,heading]]) {
    ctx.save();
    ctx.rotate(angle);
    ctx.drawImage(layer,-size/2,-size/2,size,size);
    ctx.restore();
  }
  return true;
}

// These standing sprites project their silhouettes above a ground-level collision origin.
const torsoHeight={warrior:22,drone:19,security_synth:21};
export function drawF44Reticle(ctx,target) {
  if (!target) return;
  const radius = target.r + 5;
  ctx.save();
  const lift=torsoHeight[target.type] ?? (target.type==="egg" ? target.r*1.25 : 0);
  ctx.translate(target.x,target.y-lift);
  ctx.strokeStyle="#ccf6de";
  ctx.lineWidth=1.5;
  ctx.beginPath();
  for (const x of [-1,1]) for (const y of [-1,1]) {
    ctx.moveTo(x*(radius-5),y*radius);
    ctx.lineTo(x*radius,y*radius);
    ctx.lineTo(x*radius,y*(radius-5));
  }
  ctx.stroke();
  ctx.restore();
}
