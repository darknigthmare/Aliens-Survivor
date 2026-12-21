// v1.70 — Portes animées : ouverture lissée côté vue. L'état de jeu reste le booléen du moteur
// (aucune partie de référence ne change) ; la vue fait glisser les battants vers cet état.
export const PORTE_ANIM = Object.freeze({duree: 0.35}); // secondes pour une ouverture complète (PROVISOIRE, non joué)

const lisse = k => k * k * (3 - 2 * k);

// Avance l'ouverture de `id` vers `cible` (booléen) et rend la valeur lissée dans [0,1].
// `etats` est une Map gardée par la vue ; `t` en secondes. Première vue : pas d'animation.
export function ouverturePorte(etats, id, cible, t) {
  const but = cible ? 1 : 0, e = etats.get(id);
  if (!e) { etats.set(id, {k: but, t}); return but; }
  const pas = Math.max(0, Math.min(0.1, t - e.t)) / PORTE_ANIM.duree;
  e.k = but > e.k ? Math.min(but, e.k + pas) : Math.max(but, e.k - pas); e.t = t;
  return lisse(e.k);
}

// Deux demi-battants glissent vers les montants, coupés à l'ouverture (largeur `ouvertureL`).
export function dessinerBattants(ctx, battant, largeur, hauteur, k, ouvertureL) {
  if (k >= 1) return;
  if (k <= 0) { ctx.drawImage(battant, -largeur / 2, -hauteur / 2, largeur, hauteur); return; }
  const sw = battant.naturalWidth / 2, sh = battant.naturalHeight, d = k * largeur / 2;
  ctx.save(); ctx.beginPath(); ctx.rect(-ouvertureL / 2, -hauteur / 2, ouvertureL, hauteur); ctx.clip();
  ctx.drawImage(battant, 0, 0, sw, sh, -largeur / 2 - d, -hauteur / 2, largeur / 2, hauteur);
  ctx.drawImage(battant, sw, 0, sw, sh, d, -hauteur / 2, largeur / 2, hauteur);
  ctx.restore();
}
