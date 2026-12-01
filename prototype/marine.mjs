export function loadMarineSprites() {
  const sprites = {};
  for (const pose of ["m41a_patrol_a","m41a_patrol_b","unarmed_patrol_a","unarmed_patrol_b"]) {
    const image = new Image();
    image.src = new URL(`../assets/characters/colonial_marine_original/aliens_1986/${pose}/east_000.png`, import.meta.url);
    sprites[pose] = image;
  }
  return sprites;
}

export function drawMarine(ctx, run, sprites) {
  const player = run.p;
  const equipment = run.weaponId === "weapon_m41a" ? "m41a" : "unarmed";
  const footfall = player.marineStride < 20 ? "a" : "b";
  const image = sprites[equipment + "_patrol_" + footfall];
  ctx.save();
  ctx.translate(player.x,player.y);
  ctx.rotate(player.marineHeading);
  if (player.invuln && run.tick % 6 < 3) ctx.globalAlpha = 0.55;
  if (image.complete && image.naturalWidth) {
    ctx.drawImage(image,-28,-28,56,56);
  } else {
    ctx.beginPath();
    ctx.arc(0,0,player.r,0,2*Math.PI);
    ctx.fillStyle = "#74adbc";
    ctx.fill();
    ctx.strokeStyle = "#d9eff1";
    ctx.stroke();
  }
  ctx.restore();
}
