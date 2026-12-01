export function loadAcidSprites() {
  const frames = [];
  for (const pose of ["rise","swell","burst","ripple"]) {
    const image = new Image();
    image.src = new URL(`../assets/vfx/xeno_acid_pool/${pose}/ground_000.png`, import.meta.url);
    frames.push(image);
  }
  return frames;
}

// Phase is derived from the saved expiry. A pause or a restored run keeps the
// same frame, including puddles created before the floor effect existed.
export function drawAcid(ctx,pool,tick,frames) {
  const remaining = pool.until - tick;
  if (remaining <= 0) return;
  const frame = frames[3 - (Math.floor((remaining-1)/8) % 4)];
  const size = 2 * pool.r;
  ctx.save();
  ctx.beginPath();
  ctx.arc(pool.x,pool.y,pool.r,0,2*Math.PI);
  if (frame.complete && frame.naturalWidth > 0) {
    const opacity = ctx.globalAlpha;
    ctx.globalAlpha = opacity * 0.88;
    ctx.drawImage(frame,pool.x-pool.r,pool.y-pool.r,size,size);
    ctx.globalAlpha = opacity;
  } else {
    ctx.fillStyle = "#6b8c306b";
    ctx.fill();
  }
  // The liquid has an irregular silhouette. This marks the exact world radius
  // until expiry, even while a frame is loading or a bubble collapses.
  ctx.strokeStyle = "#afc958";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
