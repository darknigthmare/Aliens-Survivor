// Balises ORI de l’expédition. Les positions et le périmètre restent en mètres.
// Les détails fins sont dessinés en pixels CSS, y compris depuis un véhicule.
import {HORDE, hordeReady} from "./world-horde.mjs";

const TURN = Math.PI * 2;
const AMBER = "#ffca70", INK = "#081718";

function spill(ctx, y, radius, colour) {
  const light = ctx.createRadialGradient(0, y, 0, 0, y, radius);
  light.addColorStop(0, colour + "98");
  light.addColorStop(.38, colour + "44");
  light.addColorStop(1, colour + "00");
  ctx.fillStyle = light;
  ctx.fillRect(-radius, y - radius, radius * 2, radius * 2);
}

function ring(ctx, radius, width, colour, fraction = 1) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  if (fraction >= 1) ctx.arc(0, 0, radius, 0, TURN);
  else ctx.arc(0, 0, radius, -Math.PI / 2, TURN * fraction - Math.PI / 2);
  ctx.stroke();
}

function drawPad(ctx, s, pad, scale, pulse, verticalScale) {
  const radius = HORDE.extractRadius * scale;
  const ready = hordeReady(s), held = s.horde.hold;
  const dx = s.player.x - pad.x, dy = s.player.y - pad.y;
  const danger = s.result === "playing" && held > 0 && Math.hypot(dx, dy) >= HORDE.extractRadius - 1;
  const signal = danger ? "#ff8c63" : ready ? "#a8f3c1" : "#c5b188";
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.scale(1 / scale, 1 / scale);

  // Ne pas remplir le disque. La bordure représente la distance mesurée par le moteur.
  ring(ctx, radius, ready ? 5 : 3, "#061618a8");
  if (!ready) ctx.setLineDash([4, 6]);
  ring(ctx, radius, ready ? 1.8 : 1, signal);
  ctx.setLineDash([]);
  if (held > 0) {
    ring(ctx, radius - 5, 5, "#061618bf");
    ring(ctx, radius - 5, 3, "#d6ffee", held / HORDE.holdDuration);
  }
  // Six feux de piste. Leur intensité reste fixe en mode effets réduits.
  ctx.save();
  for (let i = 0; i < 6; i++) {
    ctx.rotate(TURN / 6);
    if (ready) spill(ctx, radius + 3, 10 + 5 * pulse, signal);
    ctx.fillStyle = INK;
    ctx.fillRect(-4, radius + 1, 8, 5);
    ctx.fillStyle = signal;
    ctx.fillRect(-3, radius + 2, 6, 3);
  }
  ctx.restore();

  if (danger) {
    // Chevron vers le centre et arc de proximité, visibles même sans la couleur.
    ctx.save();
    ctx.rotate(Math.atan2(dy, dx));
    ctx.beginPath();
    ctx.arc(0, 0, radius + 10, -.36, .36);
    ctx.moveTo(radius + 23, -6);
    ctx.lineTo(radius + 16, 0);
    ctx.lineTo(radius + 23, 6);
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = signal; ctx.stroke();
    ctx.restore();
  }
  // Éloigner le cartouche du Marine quand il défend la moitié sud de la zone.
  if (radius >= 30) {
    const seconds = Math.ceil(HORDE.holdDuration - held);
    const label = s.result === "complete" ? "ÉVACUATION RÉUSSIE" :
      !ready ? "ÉVAC · FERMÉE" : s.seat >= 0 ? "ÉVAC · À PIED" :
      held > 0 ? (danger ? "RECENTREZ-VOUS" : "ÉVAC") + " · " + seconds + " s" : "ÉVAC · PRÊTE";
    // Keep the ground range elliptical, but make this UI label and its gap
    // screen-sized. Its contact point still follows the projected pad.
    const y = dy * scale > radius * .55 ? -radius - 20 / verticalScale : radius + 20 / verticalScale;
    ctx.save();ctx.translate(0, y);ctx.scale(1, 1 / verticalScale);
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const w = Math.ceil(ctx.measureText(label).width / 2) + 7;
    ctx.fillStyle = "#071715e8"; ctx.fillRect(-w, -10, 2 * w, 20);
    ctx.fillStyle = signal;
    ctx.fillRect(-w, -10, 2, 20); ctx.fillRect(w - 2, -10, 2, 20);
    ctx.fillText(label, 0, .5);ctx.restore();
  }
  ctx.restore();
}

function drawCase(ctx, chest, scale, pulse) {
  ctx.save();
  ctx.translate(chest.x, chest.y);
  const unit = Math.max(.68, Math.min(1.35, scale / 14)) / scale;
  ctx.scale(unit, unit);
  // Caisse nervurée, attaches, couvercle biseauté et balise de récupération.
  spill(ctx, 0, 23 + 4 * pulse, AMBER);
  ctx.fillStyle = "#030e11a6"; ctx.fillRect(-14, -5, 29, 17);
  ctx.fillStyle = INK; ctx.fillRect(-13, -9, 26, 18);
  ctx.fillStyle = "#49524e"; ctx.fillRect(-11, 0, 22, 7);
  ctx.fillStyle = "#777759"; ctx.fillRect(-11, -7, 22, 7);
  ctx.fillStyle = "#a9a783"; ctx.fillRect(-10, -5, 20, 3);
  ctx.fillStyle = AMBER; ctx.fillRect(-11, -7, 22, 1.5);
  ctx.fillRect(-11, -.5, 22, 2);
  for (const x of [-9, 5]) {
    ctx.fillStyle = "#283532"; ctx.fillRect(x, -8, 4, 16);
    ctx.fillStyle = "#dce6cc"; ctx.fillRect(x + 1, -2, 2, 4);
  }
  ctx.fillStyle = "#ffe6b5"; ctx.fillRect(-2, 3, 4, 2);
  ctx.translate(0, -16 - 3 * pulse);
  ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(0, 0); ctx.lineTo(6, -4);
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.lineWidth = 2.5; ctx.strokeStyle = AMBER; ctx.stroke();
  ctx.restore();
}

export function drawHordeSignals(ctx, s, pad, camera, reduced) {
  const {x, y, w, h, scale, verticalScale = 1} = camera;
  const pulse = reduced ? .5 : .5 + .5 * Math.sin(s.horde.elapsed * 3);
  const near = (p, margin, verticalMargin = margin) => p.zone === s.zone && p.x >= x - margin && p.x <= x + w + margin &&
    p.y >= y - verticalMargin && p.y <= y + h + verticalMargin;
  if (pad && near(pad, HORDE.extractRadius + 32 / scale, HORDE.extractRadius + 32 / (scale * verticalScale)))
    drawPad(ctx, s, pad, scale, pulse, verticalScale);
  for (const chest of s.horde.rewards.chests) {
    if (near(chest, 38 / scale)) drawCase(ctx, chest, scale, pulse);
  }
}

// Repère du plan et de la mini-carte. La pointe indique la position exacte
// et le pictogramme reste visible juste au-dessus du point du joueur.
export function drawChestPin(ctx, x, y) {
  ctx.fillStyle = INK; ctx.fillRect(x - 7, y - 16, 14, 11);
  ctx.fillStyle = AMBER; ctx.fillRect(x - 5, y - 14, 10, 7);
  ctx.fillStyle = INK; ctx.fillRect(x - 5, y - 12, 10, 1);
  ctx.fillStyle = AMBER; ctx.fillRect(x - 1, y - 12, 2, 2);
  ctx.beginPath(); ctx.moveTo(x - 3, y - 5); ctx.lineTo(x, y); ctx.lineTo(x + 3, y - 5);
  ctx.fill();
}
