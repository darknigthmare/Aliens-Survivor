// Rendu BLOCKOUT des cartes fermées v1.42 (BL-LORE-23). Formes ORIGINALES simples dessinées par code :
// aplats, hachures, rectangles. Aucun décor des œuvres n'est reproduit ; statut visuel : BLOCKOUT.
// Fonctions pures sur un contexte Canvas 2D ; aucune image, aucun accès au document.
import {CLOSED_MAPS} from "./cartes-fermees-v142.mjs";

const TILE = 32;
export const CLOSED_ART_STATUS = "BLOCKOUT";
export const CLOSED_PALETTES = Object.freeze({
  navire: Object.freeze({floor: "#27313a", floor2: "#2d3944", wall: "#0b1014", edge: "#5f7f93", label: "#a9c4d4", prop: "#4a5a66", accent: "#e3c05a"}),
  fonderie: Object.freeze({floor: "#3a2c22", floor2: "#443327", wall: "#120c08", edge: "#8d5d36", label: "#e0b890", prop: "#5c4636", accent: "#ff8f42"}),
  cargo: Object.freeze({floor: "#2b3029", floor2: "#32382f", wall: "#0c0e0b", edge: "#74805f", label: "#c3ccb0", prop: "#565f47", accent: "#d8a13c"})
});
export const closedPalette = missionId => CLOSED_PALETTES[CLOSED_MAPS[missionId].palette];

// Une tuile : sol en damier discret, mur plein avec liseré côté sol.
export function drawClosedTile(target, grid, cols, x, y, missionId) {
  const pal = closedPalette(missionId), px = x * TILE, py = y * TILE, at = (i, j) => i >= 0 && j >= 0 && i < cols && grid[j * cols + i];
  if (grid[y * cols + x]) {
    target.fillStyle = (x + y) & 1 ? pal.floor : pal.floor2; target.fillRect(px, py, TILE, TILE);
    target.fillStyle = "rgba(255,255,255,.04)"; target.fillRect(px + 2, py + 2, TILE - 4, 1);
    return;
  }
  target.fillStyle = pal.wall; target.fillRect(px, py, TILE, TILE);
  target.fillStyle = pal.edge;
  if (at(x, y + 1)) target.fillRect(px, py + TILE - 3, TILE, 3);
  if (at(x, y - 1)) target.fillRect(px, py, TILE, 3);
  if (at(x + 1, y)) target.fillRect(px + TILE - 3, py, 3, TILE);
  if (at(x - 1, y)) target.fillRect(px, py, 3, TILE);
}

// Décor vivant : noms des salles, blocs d'encombrement, sas fermés, balises d'objectif, mention BLOCKOUT.
export function drawClosedMap(ctx, run) {
  const def = CLOSED_MAPS[run.missionId], pal = closedPalette(run.missionId), c = run.closed;
  ctx.save();
  ctx.font = "13px monospace"; ctx.textAlign = "left"; ctx.fillStyle = pal.label;
  for (const z of def.zones) ctx.fillText(z.label, z.rect[0] * TILE + 10, z.rect[1] * TILE + 20);
  ctx.font = "10px monospace"; ctx.fillStyle = pal.edge;
  ctx.fillText("BLOCKOUT · plan original, non fidèle", def.zones[0].rect[0] * TILE + 10, def.zones[0].rect[1] * TILE + 34);
  for (const [x, y, w, h] of def.cargo) {
    const px = x * TILE + 3, py = y * TILE + 3, pw = w * TILE - 6, ph = h * TILE - 6;
    ctx.fillStyle = pal.prop; ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = pal.edge; ctx.lineWidth = 2; ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + pw, py + ph); ctx.moveTo(px + pw, py); ctx.lineTo(px, py + ph); ctx.lineWidth = 1; ctx.stroke();
  }
  def.seals.forEach(([x, y, w, h], i) => {
    if (c.step > i) return;
    const px = x * TILE, py = y * TILE;
    ctx.fillStyle = pal.prop; ctx.fillRect(px, py, w * TILE, h * TILE);
    ctx.fillStyle = pal.accent;
    for (let k = 0; k < h * TILE; k += 16) ctx.fillRect(px + 4, py + k + 4, w * TILE - 8, 6);
    ctx.strokeStyle = pal.wall; ctx.lineWidth = 2; ctx.strokeRect(px + 1, py + 1, w * TILE - 2, h * TILE - 2);
  });
  ctx.textAlign = "center";
  def.objectives.forEach((o, i) => {
    const done = c.step > i, current = c.step === i, pulse = .5 + .5 * Math.sin(run.tick * .15);
    ctx.fillStyle = done ? "#2f6a4f" : current ? "#b3872b" : "#3a4442"; ctx.fillRect(o.point.x - 12, o.point.y - 12, 24, 24);
    ctx.strokeStyle = current ? `rgba(255,207,122,${.4 + .6 * pulse})` : "#9ac1ae"; ctx.lineWidth = current ? 3 : 1.5;
    ctx.strokeRect(o.point.x - 12, o.point.y - 12, 24, 24);
    ctx.fillStyle = "#f0f4ee"; ctx.font = "bold 12px monospace"; ctx.fillText(done ? "✓" : String(i + 1), o.point.x, o.point.y + 4);
    if (current && c.holdUntil) {
      const k = Math.max(0, Math.min(1, 1 - (c.holdUntil - run.tick) / o.hold));
      ctx.strokeStyle = "#ffcf7a"; ctx.lineWidth = 4; ctx.beginPath();
      ctx.arc(o.point.x, o.point.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
    }
  });
  ctx.font = "bold 11px monospace"; ctx.fillStyle = pal.label; ctx.fillText(def.exitLabel, def.exit.x, def.exit.y - 40);
  ctx.restore();
}
