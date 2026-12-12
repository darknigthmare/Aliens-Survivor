import {sentryIntegrity} from "./deployment-evolutions.mjs";

export function loadSentrySprites() {
  const base = new Image();
  base.src = new URL("../assets/equipment/weapon_sentry/aliens_1986/tripod/fixed_000.png", import.meta.url);
  const head = new Image();
  head.src = new URL("../assets/equipment/weapon_sentry/aliens_1986/head/east_000.png", import.meta.url);
  return { base, head };
}

export function drawSentry(ctx, sentry, sprites, tick) {
  ctx.save();
  ctx.translate(sentry.x, sentry.y);
  if (sprites.base.complete && sprites.base.naturalWidth) {
    ctx.drawImage(sprites.base, -23, -23, 46, 46);
  } else {
    ctx.fillStyle = "#77806b";
    ctx.fillRect(-8, -5, 16, 10);
  }

  ctx.save();
  ctx.rotate(sentry.heading ?? 0);
  if (sprites.head.complete && sprites.head.naturalWidth) {
    ctx.drawImage(sprites.head, -21, -21, 42, 42);
  } else {
    ctx.fillStyle = "#93a18c";
    ctx.fillRect(-8, -3, 24, 6);
  }
  if (sentry.lastShot >= 0 && tick - sentry.lastShot < 3) {
    ctx.fillStyle = "#fff0bc";
    ctx.beginPath();
    ctx.moveTo(19, -2);
    ctx.lineTo(26, 0);
    ctx.lineTo(19, 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = "#182422";
  ctx.fillRect(-12, -24, 24, 3);
  ctx.fillStyle = "#a3d6b8";
  ctx.fillRect(-12, -24, 24 * sentry.ammo / 45, 3);
  if((sentry.corrosionTicks??0)>0){
    ctx.fillStyle="#182422";ctx.fillRect(-12,-20,24,2);
    ctx.fillStyle="#e4a364";ctx.fillRect(-12,-20,24*sentryIntegrity(sentry),2);
  }
  ctx.restore();
}
