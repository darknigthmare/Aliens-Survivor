// v1.71 — Marche procédurale des sprites à pose unique (dessin seul) : la phase avance avec la distance
// parcourue, l'amplitude monte en marche et retombe à l'arrêt. Aucun état de partie : un WeakMap par acteur.
const suivis = new WeakMap();

// `acteur` : l'objet dont la position bouge (joueur, créature). `foulee` : distance d'un pas, même unité que x/y.
export function pasDeMarche(acteur, x, y, foulee) {
  if (!acteur || typeof acteur !== "object" || !(foulee > 0)) return null;
  const m = suivis.get(acteur) ?? {x, y, phase: 0, amp: 0};
  const d = Math.hypot(x - m.x, y - m.y);
  const pas = d < foulee * 2 ? d : 0; // saut (téléportation, nouvelle carte) : pas de pas
  m.phase = (m.phase + pas / foulee * Math.PI) % (Math.PI * 2);
  m.amp += ((pas > foulee * .01 ? 1 : 0) - m.amp) * .2;
  m.x = x; m.y = y;
  suivis.set(acteur, m);
  return m.amp > .02 ? {phase: m.phase, amp: m.amp} : null;
}

// À appeler dans le repère du sprite déjà orienté (x vers l'avant) : balancement latéral, pulsation de foulée.
export function appliquerMarche(ctx, marche, oblique = false) {
  if (!marche) return;
  const s = Math.sin(marche.phase), c = Math.abs(Math.cos(marche.phase)), a = marche.amp;
  if (oblique) { ctx.translate(0, -c * 2.2 * a); ctx.rotate(s * .05 * a); return; }
  ctx.rotate(s * .07 * a);
  ctx.scale(1 + .03 * c * a, 1 - .03 * c * a);
}
