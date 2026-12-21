// v1.71 — Props animés (dessin seul, aucun état de partie) : bulles des bouches d'acide, voyants de porte,
// soupape des cuves, lueur des consoles. `t` en secondes ; `graine` décale chaque prop pour éviter le synchronisme.
const frac = v => v - Math.floor(v);
const bruit = n => frac(Math.sin(n * 12.9898) * 43758.5453);

// Bouche d'acide : 4 bulles qui gonflent puis crèvent, cycle de 1,6 s chacune.
export function bullesAcide(ctx, x, y, r, t, graine = 0) {
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const a = frac(t / 1.6 + i / 4 + bruit(graine + i)), ang = bruit(graine * 7 + i) * 6.283, d = r * .45 * bruit(graine + i * 3);
    ctx.globalAlpha = a < .85 ? .75 : (1 - a) / .15 * .75;
    ctx.fillStyle = "#b9ec4a"; ctx.beginPath();
    ctx.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d, 1 + a * r * .18, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Voyants aux deux montants d'une porte, repère local (axe x, centrée) : vert fixe ouverte, rouge clignotant
// (2 Hz) fermée, ambre pendant le mouvement.
export function voyantsPorte(ctx, longueur, k, t) {
  const bouge = k > .02 && k < .98, couleur = bouge ? "#ffbf43" : k >= .98 ? "#6fe08a" : "#ff4a3a";
  if (!bouge && k < .98 && frac(t * 2) > .5) return;
  ctx.save(); ctx.fillStyle = couleur; ctx.shadowColor = couleur; ctx.shadowBlur = 6;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * (longueur / 2 + 4), -7, 2, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// Cuve intacte : bouffée de vapeur de soupape toutes les 3 s environ.
export function soupapeCuve(ctx, x, y, t, graine = 0) {
  const a = frac(t / 3.2 + bruit(graine));
  if (a > .3) return;
  const p = a / .3;
  ctx.save(); ctx.globalAlpha = .45 * (1 - p); ctx.fillStyle = "#e6eef2";
  ctx.beginPath(); ctx.arc(x + 6 + p * 6, y - 8 - p * 12, 2 + p * 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Console : lueur d'écran qui scintille (mètres ou pixels, selon le repère de l'appelant).
export function lueurConsole(ctx, x, y, r, t, graine = 0) {
  const n = Math.floor(t * 9) + Math.floor(graine * 97);
  const a = .16 + .1 * bruit(n) + (bruit(n * 3) > .93 ? .18 : 0);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = "#8affc2";
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
