// v1.76 — Anatomie par espèce et profils d'armes, tracés par code (dessin seul, aucune règle de jeu).
// Remplace, quand aucun sprite n'existe pour la vue demandée, les polygones BLOCKOUT et la silhouette unique.
// Tracés originaux : aucun photogramme ni modèle copié. Chaque trait distinctif porte sa source dans
// docs/bible/213_V176_FIDELITE_FRANCHISE.md ; « verifie: false » = de mémoire, à contrôler sur l'œuvre.
import {contextProjection, groundScale} from "./mission-projection.mjs";
const TAU = Math.PI * 2;

// Champs : corps (plan général), peau/clair/fond (couleurs), tete (dome, nervure, crete, pointe, crane, lisse),
// tubes (paires de tubes dorsaux), queue (dard, lame, aucune), quatre (quadrupède), digit (digitigrade), k (carrure).
const x = def => Object.freeze({corps: "xeno", peau: "#1d2326", clair: "#7f8f94", fond: "#0b0f11", tete: "nervure", tubes: 2, queue: "dard", k: 1, ...def});
const h = def => Object.freeze({corps: "humain", peau: "#c9a88c", tenue: "#3a4046", clair: "#8f999f", fond: "#12171a", arme: true, k: 1, ...def});
const petit = def => Object.freeze({corps: "larve", peau: "#c3a98a", clair: "#ead9bd", fond: "#4a372a", bras: 0, ...def});
const pince = def => Object.freeze({corps: "facehugger", peau: "#c7b08a", clair: "#eadbb8", fond: "#5a4833", ...def});

export const ANATOMIES = Object.freeze({
  // Films
  fr_big_chap: x({tete: "dome", peau: "#1b2224", clair: "#8b9ca0", verifie: true}),
  fr_runner: x({tete: "dome", tubes: 0, quatre: true, digit: true, peau: "#5a3a24", clair: "#c08d57", fond: "#24150c", verifie: true}),
  fr_f92_young_runner: x({tete: "dome", tubes: 0, quatre: true, digit: true, peau: "#8d6a49", clair: "#dcbf94", fond: "#3b2818", k: .8, verifie: true}),
  fr_resurrection_warrior: x({tete: "dome", digit: true, peau: "#2d251d", clair: "#93806a", fond: "#120d09", verifie: true}),
  fr_cloned_queen: x({corps: "reine", tete: "crete", digit: true, peau: "#333523", clair: "#93906a", fond: "#14150c", verifie: true}),
  fr_newborn: x({tete: "crane", tubes: 0, queue: "aucune", peau: "#cbb6a2", clair: "#efe2d2", fond: "#5d4437", k: 1.1}),
  fr_failed_clone: x({tete: "crane", tubes: 0, quatre: true, peau: "#8d7274", clair: "#cbb0ac", fond: "#3a2a2c", k: .9}),
  fr_deacon: x({tete: "pointe", tubes: 0, queue: "aucune", peau: "#5d7a87", clair: "#bcd5de", fond: "#22333b"}),
  fr_engineer: h({peau: "#d5dcdd", tenue: "#39444a", clair: "#8fa0a6", arme: false, chauve: true, cotes: true, k: 1.15, haut: 1.15, verifie: true}),
  fr_neomorph: x({tete: "lisse", tubes: 0, digit: true, peau: "#ddd5c8", clair: "#fbf7ef", fond: "#7d7062"}),
  fr_bloodburster: x({tete: "lisse", tubes: 0, digit: true, quatre: true, peau: "#e8dccd", clair: "#fff8ee", fond: "#8f4b45", k: .9}),
  fr_protomorph: x({tete: "dome", tubes: 0, digit: true, peau: "#22282b", clair: "#8b989c", k: .92}),
  fr_romulus_warrior: x({tete: "dome", peau: "#1e2527", clair: "#82949a"}),
  fr_offspring: x({tete: "crane", tubes: 1, peau: "#c9beb5", clair: "#f1e9e1", fond: "#574741", k: .95}),
  fr_f79_chestburster: petit({bras: 0, verifie: true}),
  fr_f97_chestburster: petit({bras: 1}),
  fr_c17_chestburster: petit({bras: 2, peau: "#b9b2a2", clair: "#eee8da", fond: "#45413a"}),
  fr_f24_chestburster: petit({bras: 0, peau: "#a18a7c", clair: "#d9c5b5", fond: "#3a2c26"}),
  fr_c17_facehugger: pince({peau: "#cdbf9f"}),
  fr_f97_facehugger: pince({peau: "#b79a70"}),
  fr_facehugger_swarm: pince({}),
  // Jeux sous licence
  fr_isolation_drone: x({tete: "dome", digit: true, peau: "#1a1f21", clair: "#93a3a8", verifie: true}),
  fr_iso_facehugger: pince({}),
  fr_acm_soldier: x({peau: "#20262b", clair: "#8ea2b0"}),
  fr_acm_facehugger: pince({peau: "#bca582"}),
  fr_lurker: x({tete: "dome", peau: "#171b1d", clair: "#6b7a7f"}),
  fr_boiler: x({tete: "lisse", tubes: 0, pustules: true, peau: "#4a4627", clair: "#a7a162", fond: "#1d1b0d", verifie: true}),
  fr_crusher: x({tete: "belier", tubes: 1, quatre: true, digit: true, peau: "#2b2a26", clair: "#a48e63", k: 1.15, verifie: true}),
  fr_raven: x({tete: "crete", peau: "#15181a", clair: "#74797d", k: 1.15}),
  fr_praetorian: x({tete: "crete", peau: "#1b2023", clair: "#87959b", k: 1.1}),
  fr_prowler: x({tete: "nervure", tubes: 1, quatre: true, digit: true, peau: "#4a211c", clair: "#b0685a", fond: "#1d0b09", verifie: true}),
  fr_burster: x({tete: "lisse", tubes: 1, pustules: true, peau: "#3b3d22", clair: "#b2bb6a", fond: "#16170b"}),
  fr_fte_runner: x({tete: "dome", tubes: 0, quatre: true, digit: true, peau: "#2b2725", clair: "#94887f"}),
  fr_fte_drone: x({tete: "dome", peau: "#20292e", clair: "#86a3af"}),
  fr_fte_warrior: x({peau: "#20272b", clair: "#93a2a8", k: 1.08}),
  fr_fte_spitter: x({tete: "lisse", tubes: 1, gorge: "#cfe05a", peau: "#30371f", clair: "#9aa65a"}),
  fr_fte_crusher: x({tete: "belier", tubes: 1, quatre: true, digit: true, peau: "#24282a", clair: "#b9bbb4", k: 1.15}),
  fr_dd_drone: x({tete: "dome", peau: "#1b2321", clair: "#7a948b"}),
  fr_dd_warrior: x({peau: "#1d2725", clair: "#84a096"}),
  fr_dd_runner: x({tete: "dome", tubes: 0, quatre: true, digit: true, peau: "#2a2b26", clair: "#9aa093"}),
  fr_dd_praetorian: x({tete: "crete", peau: "#182220", clair: "#86a59a", k: 1.1}),
  fr_dd_charger: x({tete: "belier", tubes: 1, quatre: true, digit: true, peau: "#252b28", clair: "#9ab3a7", k: 1.05}),
  fr_dd_crusher: x({tete: "belier", tubes: 1, quatre: true, digit: true, peau: "#262823", clair: "#b39a68", k: 1.15}),
  fr_dd_titan: x({tete: "belier", tubes: 2, quatre: true, digit: true, peau: "#29262a", clair: "#a59189", k: 1.2}),
  fr_dd_chestburster: petit({bras: 1, peau: "#ad9878"}),
  fr_red_warrior: x({peau: "#6d1f1b", clair: "#d98673", fond: "#290a08"}),
  // Humains et synthétiques sans sprite de trois quarts
  fr_david: h({peau: "#dcc4ae", tenue: "#6a5a48", clair: "#8f7d68", cheveux: "#b8945a", arme: false, cape: true}),
  fr_rook: h({peau: "#d8c6b6", tenue: "#5b6675", clair: "#c9cdd0", cheveux: "#4a4b4d", arme: false, tronc: true, verifie: true}),
  fr_upp_soldier: h({tenue: "#4a4f2c", clair: "#7f8650", casque: "#3b4023"}),
  fr_upp_officer: h({tenue: "#4a4a30", clair: "#a8463c", casque: "#3d3b2e"}),
  fr_upp_gunner: h({tenue: "#555a30", clair: "#8b9156", casque: "#3b4023", lourd: true, k: 1.1}),
  fr_sevastopol_survivor: h({tenue: "#5b4c3e", clair: "#a89580", cheveux: "#33261d"}),
  fr_sevastopol_looter: h({tenue: "#5a5236", clair: "#a39580", casque: "#5a3a2c"}),
  fr_seegson_security: h({tenue: "#5f5c58", clair: "#c9a24a", casque: "#1d1e20", bas: "#23262d"}),
  fr_wy_heavy_pmc: h({tenue: "#c9c7bf", clair: "#d8893a", casque: "#2b2d30", bas: "#3a3d41", lourd: true, k: 1.15}),
  fr_wy_pmc_officer: h({tenue: "#c9c7bf", clair: "#d8893a", casque: "#2b2d30", bas: "#3a3d41"}),
  fr_wy_pmc_shotgunner: h({tenue: "#c9c7bf", clair: "#d8893a", casque: "#2b2d30", bas: "#3a3d41"}),
  fr_merc_gunner: h({tenue: "#5a4632", clair: "#a87440", cheveux: "#1d1713"}),
  fr_merc_smuggler: h({tenue: "#5a2a2e", clair: "#8d7358", cheveux: "#2b1d18", bas: "#5a4a35"}),
  fr_dd_cultist: h({tenue: "#6b6638", clair: "#8f8850", cheveux: "#5a3428", bas: "#3f3a34", pioche: true, arme: false}),
  fr_lethe_cult_gunner: h({tenue: "#6b6638", clair: "#8f8850", cheveux: "#5a3428", bas: "#3f3a34"}),
  fr_fte_synth_sniper: h({peau: "#e3e6e6", tenue: "#c4c8c6", clair: "#8fa0a0", bas: "#2c3533", chauve: true, lourd: true}),
  fr_fte_synth_incinerator: h({peau: "#e3e6e6", tenue: "#cfcdc4", clair: "#e08f38", bas: "#33312e", chauve: true, lourd: true, k: 1.12})
});

// Mélange de deux couleurs #rrggbb.
export const mele = (a, b, f) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");
const NOIR = "#05080a", BLANC = "#f2f7f8";
// Tons d'un volume, du bord sombre au reflet : [part du rayon, décalage vers la lumière, couleur].
const tonsDe = new Map();
function tons(c) {
  if (!tonsDe.has(c)) tonsDe.set(c, [[1, 0, mele(c, NOIR, .55)], [.86, .1, mele(c, NOIR, .3)], [.68, .2, c], [.46, .32, mele(c, BLANC, .13)], [.24, .45, mele(c, BLANC, .3)]]);
  return tonsDe.get(c);
}
// Courbe lissée (Catmull-Rom) passant par `pts`, rayon interpolé ; n = normale, du côté du dos quand on va de la queue vers la tête.
function courbe(pts, rayons, pas = 5) {
  const N = pts.length / 2, at = i => { const k = Math.max(0, Math.min(N - 1, i)); return [pts[k * 2], pts[k * 2 + 1], rayons[k]]; }, S = [];
  for (let i = 0; i < N - 1; i++) for (let j = i ? 1 : 0; j <= pas; j++) {
    const t = j / pas, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const f = (m, k) => .5 * (2 * b[m] + (c[m] - a[m]) * k + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * k * k + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * k * k * k);
    S.push({x: f(0, t), y: f(1, t), r: b[2] + (c[2] - b[2]) * t});
  }
  S.forEach((q, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; q.nx = (b.y - a.y) / l; q.ny = -(b.x - a.x) / l; });
  return S;
}

// Plume en unités du rayon de collision : tout tracé reste sous 3 r (marge d'affichage du registre).
// `lum` : 1 = lumière venue du haut (corps debout), 0 = lumière à la verticale (vue de dessus).
export function plume(ctx, r, cote = 1, lum = 0) { // cote −1 : tracé vers la gauche, sans miroir du contexte
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const chemin = (pts, ferme) => { ctx.beginPath(); ctx.moveTo(pts[0] * r * cote, pts[1] * r); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] * r * cote, pts[i + 1] * r); if (ferme) ctx.closePath(); };
  const p = {
    trait(pts, c, w) { chemin(pts); ctx.strokeStyle = c; ctx.lineWidth = w * r; ctx.stroke(); },
    forme(pts, c, bord, w = .05) { chemin(pts, true); ctx.fillStyle = c; ctx.fill(); if (bord) { ctx.strokeStyle = bord; ctx.lineWidth = w * r; ctx.stroke(); } },
    // Avec un bord, l'ovale devient un volume éclairé ; sans bord, c'est une tache à plat.
    oeuf(px, py, a, b, c, bord, angle = 0) {
      const o = (x, y, k, m, f) => { ctx.beginPath(); ctx.ellipse(x * r * cote, y * r, k * r, m * r, angle * cote, 0, TAU); ctx.fillStyle = f; ctx.fill(); };
      if (!bord || c.length !== 7) return o(px, py, a, b, c);
      o(px, py, a + .03, b + .03, bord);
      const m = Math.min(a, b);
      for (const [k, d, f] of tons(c)) o(px, py - d * m * lum, a - m * (1 - k), b * k, f);
    },
    // Membre galbé : un contour fin puis cinq tons, chacun un seul polygone.
    fuseau(pts, rayons, c, bord = mele(c, NOIR, .8)) {
      const S = courbe(pts, rayons);
      const bande = (k, d, e, f) => {
        const g = [], h = [];
        for (const q of S) { const R = q.r * k + e, y = q.y - q.r * d * lum; g.push(q.x + q.nx * R, y + q.ny * R); h.unshift(q.x - q.nx * R, y - q.ny * R); }
        const bout = (q, sens) => { const R = q.r * k + e, y = q.y - q.r * d * lum, a = Math.atan2(q.ny, q.nx) + (sens > 0 ? 0 : Math.PI), z = []; for (let i = 1; i < 5; i++) z.push(q.x + Math.cos(a + i * Math.PI / 5) * R, y + Math.sin(a + i * Math.PI / 5) * R); return z; };
        p.forme([...g, ...bout(S.at(-1), 1), ...h, ...bout(S[0], -1)], f);
      };
      bande(1, 0, .03, bord);
      for (const [k, d, f] of tons(c)) bande(k, d, 0, f);
      return S;
    }
  };
  return p;
}

// Vertèbres et épines le long d'une courbe, du côté du dos (`dos` = 1) ou au centre (vue de dessus).
function vertebres(p, A, S, n, taille, dos = 1, epine = 0) {
  for (let i = 1; i < n; i++) {
    const q = S[Math.round(i / n * (S.length - 1))], x = q.x + q.nx * q.r * .85 * dos, y = q.y + q.ny * q.r * .85 * dos, k = taille * (.45 + q.r);
    if (epine) p.forme([x - q.ny * k, y + q.nx * k, x + q.nx * k * epine, y + q.ny * k * epine, x + q.ny * k, y - q.nx * k], A.peau, A.fond, .03);
    p.oeuf(x, y, k, k, mele(A.peau, A.clair, .4), A.fond);
  }
}
function dard(p, A, x, y, a, l = .5) { // lame de queue, arête claire
  const P = (d, e) => [x + Math.cos(a) * d - Math.sin(a) * e, y + Math.sin(a) * d + Math.cos(a) * e];
  p.forme([...P(-.08, 0), ...P(l * .3, .12), ...P(l, 0), ...P(l * .3, -.12)], mele(A.clair, A.peau, .35), A.fond, .04);
  p.trait([...P(0, 0), ...P(l * .85, 0)], A.clair, .035);
}
function queueDe(p, A, t, depart = -.65, long = 1.75) {
  if (A.queue === "aucune") return;
  const n = 7, pts = [], ray = [];
  for (let i = 0; i <= n; i++) { const f = i / n; pts.push(depart - f * long, Math.sin(t * .14 - f * 3.2) * .42 * f); ray.push(.2 * (1 - f) + .045); }
  vertebres(p, A, p.fuseau(pts, ray, A.peau, A.fond), 15, .13, 0);
  const X = pts[n * 2], Y = pts[n * 2 + 1];
  dard(p, A, X, Y, Math.atan2(Y - pts[n * 2 - 1], X - pts[n * 2 - 2]), .38);
}

function griffe(p, A, x, y, a, l) { // doigt en deux phalanges et ongle
  const b = a + .35, X = x + Math.cos(a) * l * .55, Y = y + Math.sin(a) * l * .55;
  p.trait([x, y, X, Y], A.fond, .1); p.trait([x, y, X, Y], A.peau, .06);
  p.trait([X, Y, X + Math.cos(b) * l * .5, Y + Math.sin(b) * l * .5], A.clair, .04);
}
function membre(p, A, x0, y0, x1, y1, x2, y2, griffes, w = .17) {
  const m = (a, b, f) => a + (b - a) * f, B = mele(A.peau, A.clair, .3);
  p.fuseau([x0, y0, m(x0, x1, .45), m(y0, y1, .45), x1, y1], [w * .72, w * .74, w * .42], A.peau, A.fond);
  p.fuseau([x1, y1, m(x1, x2, .35), m(y1, y2, .35), x2, y2], [w * .42, w * .5, w * .3], A.peau, A.fond);
  p.trait([m(x0, x1, .2), m(y0, y1, .2), m(x0, x1, .85), m(y0, y1, .85)], B + "90", w * .13); // tendons
  p.trait([m(x1, x2, .15), m(y1, y2, .15), m(x1, x2, .9), m(y1, y2, .9)], B + "90", w * .11);
  p.oeuf(x1, y1, w * .46, w * .46, B, A.fond);
  if (griffes) { const a = Math.atan2(y2 - y1, x2 - x1); for (const d of [-.6, -.2, .2, .6]) griffe(p, A, x2, y2, a + d - .15, .3); }
}

function tete(p, A) {
  const F = A.fond, P = A.peau, C = A.clair;
  switch (A.tete) {
    case "dome": // crâne long, voûte lisse et translucide, reflet unique
      p.oeuf(1.15, 0, .95, .34, P, F); p.oeuf(1.08, 0, .8, .25, C + "38"); p.oeuf(1.05, -.1, .58, .05, C + "b0"); break;
    case "nervure": // crâne côtelé, sans voûte
      p.oeuf(1.15, 0, .93, .35, P, F);
      for (const y of [-.2, -.07, .07, .2]) p.trait([.42, y, 1.1, y * 1.15, 1.72, y * .6], C + "b0", .05);
      break;
    case "lisse":
      p.oeuf(1, 0, .66, .32, P, F); p.oeuf(.95, -.09, .4, .07, C); break;
    case "pointe": // crâne effilé vers l'arrière et vers l'avant
      p.forme([.25, 0, .75, -.31, 1.35, -.24, 2, 0, 1.35, .24, .75, .31], P, F); p.trait([.5, -.08, 1.5, -.08], C, .08); break;
    case "crane": // face proche d'un crâne humain
      p.oeuf(1.02, 0, .6, .4, P, F); p.oeuf(.9, -.1, .32, .12, C);
      for (const y of [-.17, .17]) p.oeuf(1.36, y, .1, .09, F);
      p.trait([1.54, -.09, 1.54, .09], F, .05); break;
    case "belier": // bouclier frontal en éventail, plus large que les épaules
      p.oeuf(1.2, 0, .5, .3, P, F);
      p.forme([1.75, 0, 1.5, -.42, .75, -.92, .1, -.72, .3, 0, .1, .72, .75, .92, 1.5, .42], P, mele(P, C, .5), .07);
      for (const y of [-.62, -.3, 0, .3, .62]) p.trait([.4, y * .9, 1.35, y * .5], C + "a0", .06);
      break;
    case "crete": // collerette dirigée vers l'arrière, tête étroite dessous
      p.oeuf(1.45, 0, .5, .22, P, F);
      p.forme([1.75, 0, 1.3, -.34, .5, -.68, -.15, -.52, .02, -.26, -.25, 0, .02, .26, -.15, .52, .5, .68, 1.3, .34], P, mele(P, C, .5), .06);
      for (const y of [-.42, -.2, 0, .2, .42]) p.trait([.05, y, 1.3, y * .5], C + "90", .055);
      break;
  }
  if (A.tete === "dome" || A.tete === "nervure") for (const y of [-.26, .26]) p.trait([.4, y * .8, 1.1, y * 1.12, 1.75, y * .75], mele(P, C, .35), .04); // conduits latéraux
  if (A.tete !== "crane" && A.tete !== "belier") for (const y of [-.07, .07]) p.oeuf(A.tete === "lisse" ? 1.6 : 1.98, y, .06, .035, "#dfe7e6"); // mâchoire
}

const CORPS = {
  xeno(p, A, t) {
    const k = A.k, pas = Math.sin(t * .28) * .22, q = A.quatre;
    queueDe(p, A, t);
    for (const s of [-1, 1]) {
      const d = pas * s;
      // Pattes arrière : digitigrades = genou en avant puis jarret rejeté en arrière.
      if (A.digit) { membre(p, A, -.45, s * .25, -.05 + d, s * .85 * k, -.55 + d, s * .95 * k, false, .22); p.trait([-.55 + d, s * .95 * k, -.2 + d, s * 1.12 * k], A.peau, .1); }
      else membre(p, A, -.45, s * .25, -.35 + d, s * .85 * k, -.05 + d, s * 1.05 * k, true, .2);
      if (q) membre(p, A, .35, s * .3, .35 - d, s * .85 * k, .85 - d, s * .95 * k, true, .19);
      else membre(p, A, .35, s * .35, .55 - d, s * .98 * k, 1.12 - d * .6, s * .72 * k, true, .16);
    }
    p.oeuf(-.42, 0, .42, .27 * k, A.peau, A.fond);
    p.oeuf(.12, 0, .58, .4 * k, A.peau, A.fond);
    for (const cx of [-.24, -.1, .04, .18, .32]) for (const s of [-1, 1]) p.trait([cx, s * .08, cx - .06, s * .33 * k], mele(A.peau, A.clair, .55), .035); // côtes
    for (let i = 0; i < 9; i++) p.oeuf(-.72 + i * .15, 0, .06, .085, mele(A.peau, A.clair, .45), A.fond); // échine
    if (A.pustules) for (const [a, b, c] of [[-.35, -.2, .17], [-.1, .22, .2], [.2, -.24, .19], [-.5, .15, .13], [.35, .18, .14]]) { p.oeuf(a, b, c, c, "#b9c44a", A.fond, 0, .05); p.oeuf(a - .04, b - .04, c * .4, c * .4, "#eef3a6"); }
    for (let i = 0; i < A.tubes; i++) for (const s of [-1, 1]) { // tubes dorsaux par paires, bout ouvert
      const bx = .22 - i * .42;
      p.fuseau([bx, s * .16, bx - .16, s * .36, bx - .44, s * .48], [.1, .09, .07], A.peau, A.fond);
      p.oeuf(bx - .46, s * .49, .05, .05, NOIR);
    }
    if (A.gorge) p.oeuf(.58, 0, .24, .3, A.gorge + "b0");
    tete(p, A);
  },
  reine(p, A, t) {
    CORPS.xeno(p, A, t);
    for (const s of [-1, 1]) membre(p, A, .5, s * .14, .95, s * .4, 1.3, s * .3, true, .09); // petite paire de bras thoraciques
    tete(p, A);
  },
  larve(p, A, t) {
    const n = 7;
    for (let i = n; i >= 0; i--) {
      const f = i / n, X = .5 - f * 2.6, Y = Math.sin(t * .28 - f * 5) * .3 * f, w = .42 * (1 - f) + .08;
      p.oeuf(X, Y, .28, w, A.peau, A.fond, 0, .06);
    }
    for (let b = 0; b < A.bras; b++) for (const s of [-1, 1]) membre(p, A, .3 - b * .75, s * .25, .5 - b * .75, s * .68, .85 - b * .75, s * .6, false, .12);
    p.oeuf(.85, 0, .62, .38, A.peau, A.fond); p.oeuf(.75, -.12, .38, .09, A.clair);
    p.trait([1.34, -.14, 1.4, 0, 1.34, .14], "#e9eceb", .07);
  },
  facehugger(p, A, t) {
    const pts = []; for (let i = 0; i <= 6; i++) pts.push(-.5 - i * .33, Math.sin(t * .14 + i * .9) * .07 * i);
    const S = p.fuseau(pts.map((v, i) => i < 2 ? v + (i ? 0 : .3) : v), [.14, .13, .11, .09, .07, .05, .03], A.peau, A.fond); // queue segmentée
    for (let i = 3; i < S.length; i += 3) p.trait([S[i].x + S[i].nx * S[i].r * .8, S[i].y + S[i].ny * S[i].r * .8, S[i].x - S[i].nx * S[i].r * .8, S[i].y - S[i].ny * S[i].r * .8], A.fond + "90", .03);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { // huit doigts articulés
      const a = .5 - i * .34, d = Math.sin(t * .42 + i * 1.7 + s) * .12;
      p.fuseau([a * .7, s * .3, a * 1.2 + d * .5, s * .66, a * 1.5 + d, s * .95], [.09, .07, .08], A.peau, A.fond);
      p.fuseau([a * 1.5 + d, s * .95, a * 1.8 + d + .05, s * 1.16, a * 2 + d + .15, s * 1.32], [.08, .055, .03], A.peau, A.fond);
    }
    for (const s of [-1, 1]) p.oeuf(-.42, s * .34, .3, .19, A.peau, A.fond, s * .4); // poches latérales
    p.oeuf(.05, 0, .66, .42, A.peau, A.fond); p.trait([-.5, 0, .55, 0], A.clair, .09);
    for (const X of [-.25, 0, .25]) p.trait([X, -.26, X + .05, 0, X, .26], A.clair + "80", .05);
  },
  humain(p, A, t) {
    const k = A.k, pas = Math.sin(t * .28) * .28;
    if (!A.tronc) for (const s of [-1, 1]) { p.fuseau([-.1, s * .26, .02 + pas * s * .5, s * .3, .12 + pas * s, s * .32], [.18, .16, .13], A.bas ?? A.tenue, A.fond); p.oeuf(.22 + pas * s, s * .32, .22, .12, "#23272a", NOIR); }
    else { p.oeuf(-.5, 0, .4, .5, "#e9ecea90"); for (const y of [-.25, 0, .22]) p.trait([-.3, y, -.85, y * 1.6], "#eef1ef", .07); } // bas du corps arraché, fluide blanc
    if (A.cape) p.forme([.15, -.72 * k, -.75, -.6, -.95, 0, -.75, .6, .15, .72 * k], A.tenue, A.fond);
    p.oeuf(-.02, 0, .4, .8 * k, A.tenue, A.fond); // épaules
    for (const s of [-1, 1]) { p.oeuf(.02, s * .62 * k, .27, .22, A.tenue, A.clair, 0, .06); p.fuseau([.05, s * .66 * k, .36, s * .7 * k, .62, s * (A.arme ? .36 : .62)], [.15, .12, .09], A.tenue, A.fond); p.oeuf(.68, s * (A.arme ? .34 : .62), .11, .11, A.peau); }
    if (A.cotes) for (const y of [-.4, -.2, 0, .2, .4]) p.trait([-.28, y, .26, y * .9], A.clair, .06);
    else p.trait([-.18, -.42, -.18, .42], A.clair, .08);
    if (A.arme) { const L = A.lourd ? 1.75 : 1.45; p.trait([.3, .3, L, .2], "#0c0f11", A.lourd ? .26 : .19); p.trait([.4, .26, L - .1, .17], "#5a6266", .06); }
    if (A.pioche) { p.trait([.2, .45, 1.15, .1], "#7a5a3a", .11); p.trait([.95, -.25, 1.18, .08, 1.12, .42], "#b9bcb8", .13); }
    const c = A.casque ?? (A.cheveux ?? A.peau);
    p.oeuf(.12, 0, .34, .31, c, A.fond);
    if (A.casque) p.trait([.36, -.17, .42, 0, .36, .17], A.clair, .08); else if (!A.chauve) p.oeuf(.3, 0, .14, .2, A.peau); else p.oeuf(.06, -.08, .14, .08, "#ffffff80");
  }
};

// Vue trois quarts : les mêmes traits, debout et de profil (pieds à y = 0, face vers +x, y négatif vers le haut).
function dents(p, x0, y0, x1, y1, n, h) { for (let i = 0; i < n; i++) { const f = i / (n - 1), X = x0 + (x1 - x0) * f, Y = y0 + (y1 - y0) * f; p.forme([X - .035, Y, X + .035, Y, X + .01, Y + h], "#dfe7e6"); } }
function machoire(p, A, X, Y) { // gueule entrouverte, dents, mâchoire basse
  p.fuseau([X - .5, Y + .02, X - .2, Y + .13, X + .05, Y + .08], [.09, .08, .045], A.peau, A.fond);
  p.forme([X - .42, Y - .1, X + .06, Y - .06, X + .03, Y + .06, X - .35, Y + .05], "#1a0b0c");
  dents(p, X - .3, Y - .09, X + .04, Y - .05, 5, .085); dents(p, X - .26, Y + .08, X + .02, Y + .07, 4, -.07);
  p.trait([X - .48, Y - .12, X - .4, Y + .02, X - .5, Y + .12], mele(A.peau, A.clair, .5), .04); // tendon de la joue
}
function profilTete(p, A, X, Y) {
  const F = A.fond, P = A.peau, C = A.clair, M = mele(P, C, .45);
  const crane = (pts, ray) => p.fuseau(pts.map((v, i) => v + (i % 2 ? Y : X)), ray, P, F);
  const eventail = (pts, nerfs) => { // collerette : bord épais, creux entre les nervures
    p.forme(pts, M, F, .06); const gx = pts.filter((_, i) => !(i % 2)).reduce((a, b) => a + b) / (pts.length / 2), gy = pts.filter((_, i) => i % 2).reduce((a, b) => a + b) / (pts.length / 2);
    p.forme(pts.map((v, i) => { const g = i % 2 ? gy : gx; return g + (v - g) * .87; }), mele(P, NOIR, .35));
    for (const [a, b, c, d] of nerfs) p.fuseau([a, b, (a + c) / 2, (b + d) / 2 - .04, c, d], [.075, .06, .035], P, mele(P, NOIR, .6));
  };
  switch (A.tete) {
    case "dome": case "nervure": {
      machoire(p, A, X + .92, Y + .42);
      const S = crane([-1.12, -.26, -.62, -.24, 0, -.06, .52, .12, .94, .27], [.15, .29, .34, .27, .12]);
      if (A.tete === "dome") { // voûte translucide et reflet mouillé
        p.oeuf(X - .28, Y - .2, .66, .15, C + "2c", null, .2); p.trait(S.slice(3, 17).flatMap(q => [q.x + q.nx * q.r * .62, q.y + q.ny * q.r * .62]), BLANC + "a8", .05);
      } else for (const v of [-.5, -.1, .3, .66]) p.trait(S.slice(2, 17).flatMap(q => [q.x + q.nx * q.r * v, q.y + q.ny * q.r * v]), mele(P, C, .3 + v * .4), .045); // crâne côtelé
      p.trait(S.slice(1, 18).flatMap(q => [q.x - q.nx * q.r * .78, q.y - q.ny * q.r * .78]), M, .05); // conduit latéral
      for (let i = 3; i < 16; i += 2) p.oeuf(S[i].x - S[i].nx * S[i].r * .78, S[i].y - S[i].ny * S[i].r * .78, .035, .035, F);
      break;
    }
    case "lisse": machoire(p, A, X + .78, Y + .34); crane([-.5, -.1, .05, -.06, .5, .08, .8, .2], [.2, .33, .27, .12]); p.oeuf(X + .02, Y - .2, .34, .06, BLANC + "70", null, .1); break;
    case "pointe": machoire(p, A, X + .85, Y + .34); crane([-1.35, -.42, -.6, -.28, .1, -.05, .6, .1, .9, .2], [.03, .19, .33, .25, .1]); p.trait([X - 1, Y - .4, X - .1, Y - .28, X + .4, Y - .06], C, .05); break;
    case "crane": // face proche d'un crâne humain
      machoire(p, A, X + .62, Y + .36); p.oeuf(X + .12, Y - .06, .54, .42, P, F); p.oeuf(X + .45, Y - .02, .13, .11, "#180d0e"); p.oeuf(X + .47, Y - .02, .04, .04, "#c9b16a");
      p.trait([X + .3, Y - .17, X + .6, Y - .13], mele(P, NOIR, .35), .05); p.forme([X + .6, Y + .06, X + .67, Y + .16, X + .56, Y + .16], "#180d0e"); break;
    case "belier": // bouclier frontal
      machoire(p, A, X + .86, Y + .42); p.fuseau([X - .2, Y + .1, X + .35, Y + .18, X + .8, Y + .24], [.26, .24, .12], P, F);
      eventail([X + .86, Y + .12, X + .4, Y - .4, X - .1, Y - .74, X - .5, Y - .92, X - .9, Y - .62, X - .72, Y - .3, X - .6, Y - .02, X - .1, Y + .24, X + .4, Y + .2],
        [[X - .52, Y - .72, X + .45, Y - .14], [X - .62, Y - .4, X + .5, Y], [X - .5, Y - .08, X + .5, Y + .1]]); break;
    case "crete": // collerette rejetée vers l'arrière
      machoire(p, A, X + 1.0, Y + .36); p.fuseau([X, Y + .02, X + .5, Y + .1, X + .96, Y + .22], [.22, .2, .1], P, F);
      eventail([X + .9, Y + .04, X + .35, Y - .4, X - .3, Y - .78, X - .8, Y - 1, X - 1.2, Y - .8, X - 1, Y - .56, X - 1.14, Y - .34, X - .92, Y - .16, X - .5, Y + .06, X, Y + .16],
        [[X - .92, Y - .8, X + .4, Y - .22], [X - .95, Y - .5, X + .5, Y - .08], [X - .85, Y - .22, X + .5, Y + .04]]); break;
  }
}
function queueProfil(p, A, X, Y, t) {
  if (A.queue === "aucune") return;
  const o = Math.sin(t * .14) * .15;
  const S = p.fuseau([X + .15, Y - .02, X - .3, Y + .2, X - .8, Y + .42, X - 1.35, Y + .28 + o, X - 1.75, Y - .25 + o, X - 1.92, Y - .85 + o], [.2, .18, .15, .11, .075, .045], A.peau, A.fond);
  vertebres(p, A, S, 20, .11, -1, 1.7);
  dard(p, A, X - 1.93, Y - .85 + o, -Math.PI / 2 - .1, .5);
}
// Seize poses par boucle, dessinées une seule fois (une horde entière coûte alors une image par corps).
// Toutes les oscillations sont des multiples de BASE : la boucle se referme. Sans OffscreenCanvas : tracé direct.
const BASE = .14, POSES = 16, FINESSE = 36, poses = new Map();
let fenetre = -Infinity, neuves = 0;
// Lumière du haut, ombre du bas et grain fixe, posés sur le corps seul : il tient mieux à côté des sprites peints.
let grain = null;
function matiere(c, w, h) {
  if (!grain) {
    grain = new OffscreenCanvas(256, 256); const g = grain.getContext("2d");
    let n = 7;
    for (let i = 0; i < 1300; i++) { n = n * 16807 % 2147483647; const x = n % 256; n = n * 16807 % 2147483647; g.fillStyle = i % 2 ? "#ffffff14" : "#0000002e"; g.fillRect(x, n % 256, 2 + i % 5, 1 + i % 3); }
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop";
  const g = c.createLinearGradient(0, 0, w * .3, h);
  g.addColorStop(0, "#dfeaf030"); g.addColorStop(.45, "#00000000"); g.addColorStop(1, "#05080a58");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = c.createPattern(grain, "repeat"); c.fillRect(0, 0, w, h);
  c.restore();
}
export function pose(ctx, cle, r, tick, demi, haut, bas, tracer) {
  if (typeof OffscreenCanvas === "undefined") return false;
  const i = Math.floor(((tick * BASE / TAU) % 1 + 1) % 1 * POSES), k = cle + "|" + i;
  let image = poses.get(k);
  if (!image) { // au plus trois poses neuves par image affichée : au-delà, la pose voisine déjà prête
    const t = performance.now();
    if (t - fenetre > 12) { fenetre = t; neuves = 0; }
    if (neuves >= 3) for (let j = 1; j <= POSES / 2 && !image; j++) image = poses.get(cle + "|" + (i + j) % POSES) ?? poses.get(cle + "|" + (i - j + POSES) % POSES);
    if (!image) neuves++;
  }
  if (!image) {
    image = new OffscreenCanvas(Math.ceil(demi * 2 * FINESSE), Math.ceil((haut + bas) * FINESSE));
    const c = image.getContext("2d");
    c.translate(demi * FINESSE, haut * FINESSE);
    tracer(c, FINESSE, i / POSES * TAU / BASE);
    matiere(c, image.width, image.height);
    poses.set(k, image);
  }
  ctx.drawImage(image, -demi * r, -haut * r, demi * 2 * r, (haut + bas) * r);
  return true;
}
export const DEBOUT = {
  xeno(p, A, t) {
    const k = A.k, q = A.quatre, pas = Math.sin(t * .28) * .3, bas = q ? -1.5 : -2, haut = q ? -1.65 : -2.95;
    const bx = q ? -.85 : -.3, cx = q ? .45 : .2;
    queueProfil(p, A, bx - .1, bas, t);
    const orteils = (c, x) => { p.fuseau([x - .12, -.08, x + .08, -.07, x + .22, -.03], [.07, .07, .05], c.peau, c.fond); for (const d of [0, .1, .2]) p.trait([x + .14 + d * .4, -.04, x + .34 + d * .5, .01 - d * .25], c.clair, .045); };
    const jambe = (d, c) => {
      if (A.digit) { membre(p, c, bx, bas, bx + .5 + d * .6, bas * .6, bx - .15 + d, bas * .3, false, .3); p.fuseau([bx - .15 + d, bas * .3, bx - .02 + d, bas * .15, bx + .12 + d, -.08], [.085, .065, .07], c.peau, c.fond); orteils(c, bx + .16 + d); }
      else { membre(p, c, bx, bas, bx + .35 + d * .6, bas * .52, bx + d, -.12, false, .3); p.trait([bx + d, -.14, bx - .16 + d, -.02], c.peau, .07); orteils(c, bx + .06 + d); }
    };
    const bras = (d, c) => q ? membre(p, c, cx, haut + .15, cx - .1 + d * .5, haut * .5, cx + .3 + d, -.12, true, .23) : membre(p, c, cx + .1, haut + .1, cx + .15 - d * .3, haut * .68, cx + .85 - d * .4, haut * .66, true, .19);
    const loin = {...A, peau: mele(A.peau, NOIR, .5), clair: mele(A.clair, NOIR, .45)}; // membres du fond, dans l'ombre
    jambe(-pas, loin); bras(pas, loin);
    for (let i = 0; i < A.tubes; i++) for (const e of [.14, 0]) { // tubes dorsaux annelés, bout ouvert
      const X = cx - .2 - i * .3 - e, Y = haut - .08 + i * (q ? .02 : .34), c = e ? loin : A;
      const S = p.fuseau([X + .14, Y + .12, X - .16, Y - .2, X - .52, Y - .42], [.1, .1, .075], c.peau, A.fond);
      for (const j of [4, 6, 8]) p.trait([S[j].x + S[j].nx * S[j].r * .8, S[j].y + S[j].ny * S[j].r * .8, S[j].x - S[j].nx * S[j].r * .8, S[j].y - S[j].ny * S[j].r * .8], mele(c.peau, c.clair, .5), .03);
      p.oeuf(X - .54, Y - .43, .05, .055, NOIR);
    }
    const tronc = q ? p.fuseau([-1, -1.42, -.5, -1.58, 0, -1.66, .45, -1.6, .78, -1.78], [.27, .21 * k, .28 * k, .4 * k, .2], A.peau, A.fond)
      : p.fuseau([-.38, -1.86, -.34, -2.2, -.12, -2.56, .18, -2.92, .36, -3.36], [.25, .19 * k, .25 * k, .4 * k, .17], A.peau, A.fond);
    vertebres(p, A, tronc, 12, .13, 1, 1.5);
    for (let i = 8; i <= 16; i += 2) { const c = tronc[i], tx = -c.ny, ty = c.nx; p.trait([c.x + c.nx * c.r * .6, c.y + c.ny * c.r * .6, c.x - tx * .07, c.y - ty * .07, c.x - c.nx * c.r * .75 + tx * .08, c.y - c.ny * c.r * .75 + ty * .08], mele(A.peau, A.clair, .5), .05); } // cage thoracique
    for (const i of [2, 4, 6]) { const c = tronc[i]; p.trait([c.x + c.nx * c.r * .3, c.y + c.ny * c.r * .3, c.x - c.nx * c.r * .7, c.y - c.ny * c.r * .7], mele(A.peau, NOIR, .45), .04); } // abdomen
    if (A.pustules) for (const [a, b, c] of [[-.3, -.2, .17], [.1, -.3, .19], [-.15, .2, .2], [.25, .25, .15], [-.42, .52, .12]]) { p.oeuf(cx + a, haut + .15 + b, c, c, "#b9c44a", A.fond); p.oeuf(cx + a - .04, haut + .09 + b, c * .3, c * .3, "#f6fac0"); }
    jambe(pas, A);
    if (A.gorge) p.oeuf(cx + .35, haut - .25, .2, .24, A.gorge + "c0");
    for (let i = 17; i < tronc.length; i++) { const c = tronc[i]; p.trait([c.x + c.nx * c.r * .7, c.y + c.ny * c.r * .7, c.x - c.nx * c.r * .7, c.y - c.ny * c.r * .7], mele(A.peau, A.clair, .35), .035); } // cou annelé
    profilTete(p, A, cx + .35, haut - (q ? .4 : .8));
    p.oeuf(cx + (q ? 0 : .1), haut + .12, .17, .19, A.peau, A.fond); // épaule
    bras(-pas, A);
  },
  reine(p, A, t) { DEBOUT.xeno(p, A, t); membre(p, A, .45, -2.7, .8, -2.45, 1.15, -2.65, true, .11); },
  humain(p, A, t) {
    const pas = A.pas ?? Math.sin(t * .28) * .32, sol = A.tronc ? 1.75 : 0, k = A.k, T = A.tenue, y = v => v + sol; // tronc : posé au sol
    const B = A.bas ?? T, CUIR = "#24282b", dur = !!A.casque || A.lourd || A.dur; // dur : plaques et genouillères
    const ombre = c => mele(c, NOIR, .45), pli = c => mele(c, NOIR, .4);
    const jambe = (d, c, f) => {
      p.fuseau([-.02, -1.92, .06 + d * .35, -1.45, .1 + d * .6, -1, .04 + d * .85, -.55, d, -.2], [.2, .19, .145, .15, .11], c);
      p.trait([-.08 + d * .3, -1.5, .16 + d * .4, -1.42], pli(c), .035); p.trait([d * .8 - .06, -.5, d * .8 + .14, -.44], pli(c), .035);
      if (dur) p.oeuf(.16 + d * .6, -1.02, .1, .15, f ? ombre(A.clair) : mele(T, A.clair, .35), A.fond);
      p.fuseau([d - .02, -.36, d, -.14, d + .02, -.08], [.12, .12, .1], f ? ombre(CUIR) : CUIR); p.fuseau([d - .04, -.07, d + .14, -.07, d + .27, -.05], [.075, .075, .055], f ? ombre(CUIR) : CUIR); // botte
      p.trait([d - .1, .02, d + .32, .02], NOIR, .045);
    };
    const manche = (dx, main, c, peau) => { p.fuseau([dx - .05, y(-2.98), dx - .02, y(-2.68), dx + .1, y(-2.38)], [.15, .13, .105], c); p.fuseau([dx + .1, y(-2.38), (dx + .1 + main[0]) / 2, y((-2.38 + main[1]) / 2 + .02), main[0], y(main[1])], [.105, .1, .07], c); p.trait([dx - .02, y(-2.52), dx + .15, y(-2.46)], pli(c), .035); p.oeuf(main[0] + .04, y(main[1]), .09, .08, peau, A.fond); };
    if (!A.tronc) { jambe(-pas, ombre(B), true); jambe(pas, B, false); }
    else { p.oeuf(-.05, -.05, .78, .2, "#e9ecea90"); for (const X of [-.35, -.12, .1, .3]) p.fuseau([X * .5, y(-1.9), X * .9, -.1, X * 1.7, -.03], [.05, .045, .03], "#dfe4e2"); }
    if (A.cape) { p.forme([.2, y(-3.35), -.42, y(-3.3), -.62, y(-2.4), -.78, y(-1.1), -.3, y(-1), .28, y(-1.15)], T, A.fond); for (const X of [-.5, -.28, -.05, .14]) p.trait([X * .7, y(-3), X, y(-1.9), X * 1.1, y(-1.15)], X < -.2 ? pli(T) : mele(T, BLANC, .15), .05); }
    if (A.lourd) { p.forme([-.32 * k, y(-3.1), -.62 * k, y(-3), -.62 * k, y(-2.15), -.3 * k, y(-2.05)], CUIR, NOIR, .05); p.trait([-.55 * k, y(-2.9), -.55 * k, y(-2.25)], "#59646a", .04); } // sac ou réservoir
    const mainL = A.arme ? [1.05, -2.52] : [.34, -1.72], mainP = A.arme ? [.5, -2.42] : A.pioche ? [.34, -1.62] : [.22, -1.72];
    if (!A.heros) manche(.12, mainL, ombre(T), ombre(A.peau)); // un héros dessine ses bras avec son arme (v1.80)
    p.fuseau([.02, y(-3.1), .04, y(-3.25), .06, y(-3.42)], [.14, .12, .12], mele(A.peau, NOIR, .25), A.fond); // cou
    p.fuseau([-.03, y(-2), -.02, y(-2.25), .01, y(-2.65), .02, y(-3.04)], [.27 * k, .26 * k, .34 * k, .29 * k], T, A.fond);
    if (A.cotes) { // combinaison nervurée : anneaux en relief et conduit
      for (let i = 0; i < 7; i++) p.fuseau([-.27 * k, y(-3.02 + i * .16), .04, y(-2.94 + i * .16), .29 * k, y(-3 + i * .16)], [.03, .042, .03], mele(T, A.clair, .55));
      p.fuseau([-.2, y(-3.1), -.32, y(-2.6), -.22, y(-2)], [.045, .05, .045], A.clair);
    } else {
      const g = mele(T, A.clair, .3);
      if (dur) { p.forme([-.26 * k, y(-3.06), .28 * k, y(-3.08), .34 * k, y(-2.6), .22 * k, y(-2.36), -.22 * k, y(-2.34), -.32 * k, y(-2.6)], g, A.fond, .04); p.trait([-.22 * k, y(-3), .24 * k, y(-3.02)], mele(g, BLANC, .4), .035); p.trait([.05, y(-3), .07, y(-2.4)], pli(g), .035); p.trait([.12, y(-2.86), .25 * k, y(-2.86)], A.clair, .06); } // plastron
      else { p.trait([.1, y(-3.05), .13, y(-2.1)], pli(T), .035); p.trait([-.14, y(-3.05), .06, y(-2.75), .1, y(-3.06)], mele(T, BLANC, .25), .045); p.trait([-.2, y(-2.4), .02, y(-2.3)], pli(T), .035); } // col et fermeture
      p.trait([-.27 * k, y(-1.99), .27 * k, y(-1.97)], CUIR, .13); p.oeuf(.18, y(-1.97), .05, .05, "#a9a07c"); // ceinturon
      if (A.arme) for (const X of [-.24, -.04]) p.forme([X * k, y(-2.02), X * k + .15, y(-2.02), X * k + .15, y(-1.8), X * k, y(-1.8)], mele(CUIR, T, .45), NOIR, .03);
    }
    if (A.arme) { // crosse, boîtier, chargeur, garde-main, canon, visée
      const L = A.lourd ? 1.78 : 1.52, e = A.lourd ? .11 : .075, f = X => y(-2.46 - (X - .1) * .11);
      const bloc = (a, b, h, c, d = 0) => { p.trait([a, f(a) + d, b, f(b) + d], NOIR, h * 2 + .05); p.trait([a, f(a) + d, b, f(b) + d], c, h * 2 - .01); p.trait([a, f(a) + d - h * .5, b, f(b) + d - h * .5], mele(c, BLANC, .35), h * .4); };
      p.trait([.62, f(.62) + .08, .68, f(.68) + .34], NOIR, .14); p.trait([.62, f(.62) + .08, .67, f(.67) + .31], "#3a4246", .08);
      bloc(.02, .3, e * .8, "#2a2f32", .05); bloc(1, L, e * .38, "#39424a"); bloc(.36, .92, e, "#3c454a"); bloc(.84, 1.2, e * .85, "#2b3235", .01); bloc(.5, .74, .03, "#23292c", -e - .06); p.oeuf(L, f(L), .03, .03, NOIR);
      if (A.lourd) p.oeuf(L - .06, f(L), .05, .11, "#2a2f32", NOIR);
    }
    if (A.pioche) { p.fuseau([.02, y(-1.2), .5, y(-1.75), 1, y(-2.35)], [.045, .05, .045], "#7a5a3a"); p.fuseau([.66, y(-2.68), 1.02, y(-2.4), 1.14, y(-1.92)], [.025, .075, .025], "#aeb3b0"); }
    if (!A.heros) manche(-.04, mainP, T, A.peau);
    if (!A.heros) p.oeuf(-.1, y(-2.98), .17 * k, .15, dur ? mele(T, A.clair, .35) : T, A.fond); if (dur && !A.heros) p.trait([-.2 * k, y(-3.04), 0, y(-3.08)], A.clair, .045); // épaulière
    // Tête de profil : un seul contour (front, nez, lèvres, menton), puis ombre de la nuque et de la mâchoire.
    const P = A.peau, N = mele(P, NOIR, .35);
    p.forme([-.12, y(-3.36), -.23, y(-3.56), -.25, y(-3.74), -.18, y(-3.91), 0, y(-3.98), .17, y(-3.93), .26, y(-3.8), .26, y(-3.72), .29, y(-3.68), .36, y(-3.57), .29, y(-3.54), .31, y(-3.48), .28, y(-3.455), .3, y(-3.42), .25, y(-3.32), .12, y(-3.3), .02, y(-3.36)], P, mele(P, NOIR, .75), .05);
    p.forme([-.12, y(-3.36), -.23, y(-3.56), -.24, y(-3.74), -.1, y(-3.72), -.02, y(-3.5), .1, y(-3.39), .25, y(-3.36), .24, y(-3.32), .12, y(-3.3), .02, y(-3.36)], mele(P, NOIR, .22));
    p.forme([.08, y(-3.63), .22, y(-3.64), .2, y(-3.54), .11, y(-3.52)], mele(P, BLANC, .22)); // pommette
    p.trait([.3, y(-3.65), .33, y(-3.58)], mele(P, BLANC, .4), .025);
    p.forme([.12, y(-3.74), .26, y(-3.75), .24, y(-3.67), .14, y(-3.67)], N); p.oeuf(.215, y(-3.7), .035, .022, "#eef1ee"); p.oeuf(.23, y(-3.7), .018, .024, "#20262a"); // orbite, œil
    p.trait([.11, y(-3.77), .27, y(-3.77)], mele(A.cheveux ?? N, NOIR, .3), .035); p.trait([.19, y(-3.45), .28, y(-3.455)], mele(P, "#6a2a26", .5), .03);
    p.oeuf(-.05, y(-3.62), .04, .065, mele(P, BLANC, .08)); p.trait([-.06, y(-3.67), -.03, y(-3.62), -.06, y(-3.57)], N, .025);
    const c = A.casque ?? (A.chauve ? null : A.cheveux ?? "#2a211b");
    if (A.casque) {
      p.forme([-.26, y(-3.55), -.29, y(-3.78), -.2, y(-3.98), .04, y(-4.07), .25, y(-3.98), .35, y(-3.78), .1, y(-3.8), -.06, y(-3.72), -.12, y(-3.5)], c, NOIR, .045);
      p.trait([-.14, y(-3.95), .04, y(-4), .2, y(-3.94)], mele(c, BLANC, .4), .055); p.trait([.36, y(-3.79), .1, y(-3.81), -.24, y(-3.74)], A.clair, .05); p.trait([-.08, y(-3.55), .06, y(-3.38)], CUIR, .035);
    } else if (c) {
      p.forme([.28, y(-3.8), .22, y(-3.95), .02, y(-4.02), -.18, y(-3.94), -.27, y(-3.72), -.23, y(-3.45), -.1, y(-3.42), -.08, y(-3.68), .06, y(-3.82)], c, mele(c, NOIR, .6), .035);
      for (const [a, b] of [[-.16, -3.9], [-.05, -3.96], [.08, -3.97]]) p.trait([a, y(b), a - .07, y(b + .22)], mele(c, BLANC, .22), .025);
    } else p.oeuf(.02, y(-3.86), .11, .05, BLANC + "90");
  }
};

// contexte redressé ; `cote` = −1 quand la cible est à gauche. Renvoie false si l'espèce reste vue de dessus (larves, facehuggers).
export function dessinerAnatomieDebout(ctx, id, r, tick, cote = 1) {
  const A = Object.hasOwn(ANATOMIES, id) ? ANATOMIES[id] : null;
  if (!A || !DEBOUT[A.corps]) return false;
  const g = r * 1.25 * (A.haut ?? 1); // même gabarit que les sprites de trois quarts
  if (!pose(ctx, id + (cote < 0 ? "|g" : "|d"), g, tick, 3.6, 5.2, .6, (c, u, t) => DEBOUT[A.corps](plume(c, u, cote, 1), A, t))) DEBOUT[A.corps](plume(ctx, g, cote, 1), A, tick);
  return true;
}

// Repère déjà placé sur la créature et tourné vers sa cible (+x). Renvoie false si l'espèce n'a pas d'anatomie.
export function dessinerAnatomie(ctx, id, r, tick) {
  const A = Object.hasOwn(ANATOMIES, id) ? ANATOMIES[id] : null;
  if (!A) return false;
  if (!pose(ctx, id, r, tick, 3, 3, 3, (c, u, t) => CORPS[A.corps](plume(c, u), A, t))) CORPS[A.corps](plume(ctx, r), A, tick);
  return true;
}

// ---- Armes : silhouettes en pièces, en px, crosse à x = 0, canon vers +x, y positif vers le bas -------------
// p polygone à arêtes biseautées · t cylindre · b bagues · e fente sombre · v vis · o lentille · l tige ou tuyau · g lueur
const N = "#1d2225", A = "#4b5459", G = "#838d91", B = "#7b4d2c", K = "#5d6650", O = "#c9672b", J = "#d8a52c", R = "#a3372c";
export const poly = (c, ...pts) => ["p", c, pts], tube = (c, a, b, y, r, r2 = r) => ["t", c, a, b, y, r, r2], bagues = (a, b, y, r, n) => ["b", a, b, y, r, n];
export const fente = (x, y, l, h = .5) => ["e", x, y, l, h], vis = (x, y) => ["v", x, y], verre = (c, x, y, r) => ["o", c, x, y, r];
export const tige = (c, w, ...pts) => ["l", c, w, pts], lueur = (c, x, y, r) => ["g", c, x, y, r];
export const boite = (c, a, b, h, d, y = -.3) => poly(c, a, y - h + .4, a + .6, y - h, b - .8, y - h, b, y - h + .8, b, y + d, a, y + d); // boîtier à angles abattus
export const poignee = (x, y, c = N) => [tige(N, .4, x + 2, y + .2, x + 2.5, y + 1.7, x + 4.2, y + 1.6, x + 4.5, y), tige(G, .3, x + 3, y, x + 2.8, y + 1), poly(c, x, y - .3, x + 2.2, y - .3, x + 1.5, y + 3.3, x - .9, y + 3.1)];
const crosse = (c, a = 0, b = 5.5) => [poly(c, a, -1.5, b, -1.4, b, .8, a + 2.6, 1.2, a + .6, 2.8, a, 2.8), poly(N, a, -1.6, a + .8, -1.6, a + .8, 2.9, a, 2.9)];
export const crosseFil = (b, a = 0) => [tige(A, .7, b, -1, a + .5, -1, a + .5, 2.3, b, .6), tige(N, 1, a + .5, -1.2, a + .5, 2.4)];
export const chargeur = (x, y, h, w = 2.2, d = 0, c = A) => [poly(c, x, y, x + w, y, x + w + d, y + h, x + d, y + h), tige(N, .25, x + w * .35 + d * .2, y + 1, x + w * .35 + d * .8, y + h - .6), tige(N, .25, x + w * .7 + d * .2, y + 1, x + w * .7 + d * .8, y + h - .6)];
const courbe3 = (x, y, h, w = 2.4, c = N) => [poly(c, x, y, x + w, y, x + w + .5, y + h * .5, x + w + 1.7, y + h, x + 1.4, y + h + .3, x + .3, y + h * .55), tige(G, .2, x + .5, y + h * .4, x + w + .3, y + h * .35), tige(G, .2, x + 1, y + h * .75, x + w + .8, y + h * .7)]; // chargeur courbe
const lunette = (a, b, y = -3.6) => [poly(N, a + 1.6, y, a + 2.5, y, a + 2.5, y + 1.9, a + 1.6, y + 1.9), poly(N, b - 3, y, b - 2.1, y, b - 2.1, y + 1.9, b - 3, y + 1.9), tube(A, a, b, y, .6), tube(N, a, a + 1.5, y, .85), tube(N, b - 1.9, b, y, .7, 1.1), poly(N, (a + b) / 2 - .5, y - 1.1, (a + b) / 2 + .5, y - 1.1, (a + b) / 2 + .5, y, (a + b) / 2 - .5, y), verre("#8fc7e4", b - .2, y, .7)];
export const canon = (a, b, y = -.6, r = .6, c = A) => tube(c, a, b, y, r), frein = (b, y = -.6, r = .95) => [tube(N, b - 2.4, b, y, r), fente(b - 1.8, y - .2, .4, .6), fente(b - 1, y - .2, .4, .6)];
export const guidon = (x, y) => poly(N, x, y, x + .4, y - 1.3, x + .9, y - 1.3, x + 1.1, y), rail = (a, b, y) => [poly(N, a, y - .6, b, y - .6, b, y, a, y), bagues(a, b, y - .3, .3, Math.round(b - a))];
const revolver = (c, long, y = -1) => [...poignee(1, .4, B), tube(c, 5.5, long, y, .75), poly(c, 1.2, y - .8, 7.5, y - 1, 7.5, y + 1.9, 2.4, y + 1.9), tube(G, 3.4, 6.2, y + .3, 1.35), bagues(3.4, 6.2, y + .3, 1.35, 4), poly(N, .8, y - 1.5, 1.6, y - 1.5, 2, y, 1.2, y), guidon(long - 1.3, y - .7)];
export const pistolet = (c, long, p = N, y = -1) => [...poignee(1.4, .4, p), poly(N, 1, y + .3, long - 1, y + .3, long - 1.2, y + 1.6, 1, y + 1.6), poly(c, .8, y - 1.3, long, y - 1.2, long, y + .6, .8, y + .6), fente(long * .5, y - 1, 1.8, .6), bagues(1.2, 2.8, y - .3, .8, 4), guidon(long - 1.2, y - 1)];
export const lanceFlammes = (c, reservoir, long, plus = []) => [...poignee(3.6, 1.2), tige(N, .55, 6, 3.2, 3.2, 4.4, 1.2, 2.4, 1, .4), tube(reservoir, 6.4, 12.6, 3.3, 1.5), tube(N, 6, 6.9, 3.3, 1.2), tube(N, 12.1, 13, 3.3, 1), boite(c, 3, 12, 1.6, 1.8), tube(G, 11.6, long - 1.6, -.5, .7), tube(N, 13.2, long - 3.4, -.5, 1.15), bagues(13.2, long - 3.4, -.5, 1.15, 5), tube(N, long - 2, long, -.5, .9, 1.6), tige(A, .35, 12, 1.3, long - 1.2, 1.1), lueur("#ffb35a", long - .8, 1, 1), verre("#e8e2c8", 5, -.6, .8), ...plus];
const pompe = (c, bois, long, garde = B) => [canon(8, long, -1.1, .65, c), tube(A, 8, long - 2.5, .4, .55), tube(garde, 10, 14.6, .5, 1.15), bagues(10.2, 14.4, .5, 1.15, 6), boite(c, 4, 9.4, 1.6, 1.9), fente(5.8, -.9, 2.2, .7), vis(4.8, 1), vis(8.6, 1), tige(N, .4, 5.2, 1.6, 5.6, 3, 7.4, 3, 7.8, 1.6), guidon(long - 1.2, -1.6), ...bois];
export const PROFILS_ARMES = Object.freeze({
  // Aliens (1986) et équipement des Marines
  weapon_ithaca37: pompe("#3a4145", [poly(B, 0, 1.6, 4.4, -1.6, 5, .9, 3.2, 1.8, 1.6, 4, .2, 3.6)], 18), // canon court, crosse réduite à une poignée de bois
  weapon_u1_launcher: [...crosseFil(4.5), ...poignee(4, 1.3), boite(A, 3.6, 8, 1.7, 1.8), tube(K, 7.6, 16.5, -.2, 1.9), tube(N, 15.6, 17, -.2, 2.2), bagues(9, 14.5, -.2, 1.9, 4), poly(N, 10, 1.6, 12, 1.6, 11.6, 4.6, 9.8, 4.6), poly(N, 7.4, -2.2, 8, -3.8, 8.6, -3.8, 9, -2.2), vis(5, .6)],
  weapon_m42a: [...crosse(K), poly(K, 1.4, -2.2, 4.4, -2.2, 4.4, -1.3, 1.4, -1.3), ...poignee(5.2, 1.2), ...chargeur(9.6, 1.2, 2.6, 2.8), boite(K, 4.6, 13, 1.5, 1.7), poly(K, 12.6, -1.4, 17, -1, 17, .8, 12.6, 1.3), canon(16.6, 24.4), ...frein(25, -.6, .85), ...lunette(5.6, 13), tige(A, .45, 16, .8, 18.4, 4.6), fente(8.4, -.9, 2)],
  weapon_m83_sadar: [...poignee(7.6, 2), tube(K, .6, 21.6, -.3, 2.2), tube(N, 0, 1.8, -.3, 2.9, 2.4), tube(N, 20, 22, -.3, 2.4, 2.8), bagues(4, 18, -.3, 2.2, 3), poly(N, 12, 1.7, 14, 1.7, 13.6, 4.4, 11.8, 4.4), poly(A, 9, -2.4, 9, -4.6, 12, -4.6, 12.6, -2.4), verre("#8fc7e4", 11.9, -3.6, .6), poly(J, 15.4, -1.2, 17, -1.2, 17, .4, 15.4, .4), verre("#30363a", 21.8, -.3, 1.7)],
  weapon_m41ae2: [...crosseFil(5), ...poignee(4.6, 1.5), poly(N, 8, 1.4, 13, 1.4, 13, 5, 8.6, 5), vis(9.4, 4), vis(12.2, 4), boite(K, 4, 12.6, 2, 1.8), poly(A, 12, -2, 17.6, -1.8, 17.6, 1.2, 12, 1.4), bagues(12.8, 17, -.4, 1.4, 5), canon(17.4, 22, -.8, .75), ...frein(23, -.8, 1.15), tige(A, .5, 16.6, 1, 18.6, 5), tige(A, .5, 16.6, 1, 15.6, 5), ...rail(5, 11.6, -2.2), fente(6.6, -1, 2.6, .8)],
  weapon_combat_knife: [poly(N, 0, -.9, .8, -1.2, 4.6, -.9, 4.6, .9, .8, 1.2, 0, .9), bagues(.9, 4.4, 0, 1, 6), poly(A, 4.5, -2, 5.3, -2, 5.3, 2, 4.5, 2), poly("#aab4b8", 5.2, -1, 10.4, -1, 13.4, .5, 11.6, 1.1, 5.2, 1.1), tige("#e9eff1", .3, 5.4, .9, 11.6, .9, 13.2, .5), fente(6, -.4, 4, .35)],
  weapon_backup_pistol: pistolet("#3d4549", 9),
  weapon_hand_welder: [...poignee(2.2, 1.2), tube(J, .8, 7, -.2, 1.6), bagues(1.6, 5, -.2, 1.6, 3), tube(N, 0, 1.2, -.2, 1.8), tube(G, 6.8, 10, -.2, .9, .5), tube(A, 9.6, 11.6, -.2, .5), tige(N, .5, .6, .8, -0, 3, 1.4, 5), lueur("#a9e4ff", 11.9, -.2, 1.3), verre("#e6f8ff", 11.9, -.2, .45)],
  weapon_power_loader: [boite(J, 0, 9, 3.6, 4.2), poly(N, 1.4, -3.9, 2.8, -3.9, 5, 3.9, 3.6, 3.9), poly(N, 5, -3.9, 6.4, -3.9, 8.6, 3.9, 7.2, 3.9), tube(A, 8.6, 11, 0, 1.8), verre(G, 10.6, 0, 1.5), poly(J, 10, -1.4, 12.4, -4.6, 17, -4.6, 18, -2.2, 16.6, -3, 13, -2.8, 12, -.4), poly(J, 10, 1.4, 12.4, 4.6, 17, 4.6, 18, 2.2, 16.6, 3, 13, 2.8, 12, .4), tube(G, 7.6, 12.6, -2.2, .4), tube(G, 7.6, 12.6, 2.2, .4), vis(12.8, -3.7), vis(12.8, 3.7)], // pince hydraulique
  // Alien (1979)
  weapon_nostromo_incinerator: lanceFlammes("#6a6d62", "#8a8d80", 20, [...crosseFil(3.4), poly("#6a6d62", 6, -2, 6.8, -3.6, 10, -3.6, 10.8, -2)]),
  weapon_cattle_prod: [tube(N, 0, 6, 0, 1.4), bagues(.6, 5.6, 0, 1.4, 6), tube(J, 5.8, 7.4, 0, 1.5), tube("#a9aea8", 7.2, 18, 0, .65), tube(N, 17.4, 19, 0, 1.1), tige(J, .45, 18.8, -.6, 20.4, -1.5, 21.4, -1.3), tige(J, .45, 18.8, .6, 20.4, 1.5, 21.4, 1.3), tige("#bfe9ff", .3, 21.4, -1.2, 20.9, -.4, 21.7, .2, 21.3, 1.2), lueur("#bfe9ff", 21.3, 0, 1.4), tige(R, .35, 7, 1, 12, 1.5, 17.6, .7)], // deux électrodes
  weapon_harpoon_gun: [...poignee(3, 1.3, B), ...crosse("#b7b08f", 0, 4), boite("#b7b08f", 3, 12, 1.5, 1.6), tube(N, 11.6, 14.4, -.4, 1.1), tige(A, .4, 4.4, 2.2, 12.8, 2.2, 13.4, .6), verre(A, 7.6, 2.9, 1.5), verre(N, 7.6, 2.9, .6), tube(G, 13.6, 21, -.4, .35), poly(G, 20.4, -.9, 23.4, -.4, 20.4, .1), tige(G, .35, 21.2, -.4, 19.6, -1.8), tige(G, .35, 21.2, -.4, 19.6, 1), fente(6, -1, 3)],
  // Alien³ (1992) : aucune arme à feu
  weapon_fiorina_torch: [tube(B, 0, 12.6, 0, .8, 1), tige("#c2a880", .5, 3, -.8, 3.8, .8, 4.6, -.8, 5.4, .8), poly("#6b5846", 12, -1.4, 13.6, -1.9, 16.4, -1.8, 17, 0, 16.4, 1.8, 13.6, 1.9, 12, 1.4), tige("#3a2d22", .4, 13, -1.6, 14, 1.7), tige("#3a2d22", .4, 14.8, -1.7, 15.6, 1.7), lueur("#ff8a2e", 18.4, 0, 3.4), poly(O, 15.8, -1.6, 18, -2.6, 18.8, -1.4, 21.4, -.6, 19.4, .3, 20.4, 1.7, 17.6, 1.7), poly("#ffd37a", 16.2, -.7, 19, -.4, 17.4, .9)],
  weapon_fiorina_axe: [poly(B, 0, -.5, 1, -.9, 6, -.6, 16.6, -.7, 16.6, .7, 6, .7, 1, 1.2, 0, 1), poly(R, 13.2, -1.3, 13.6, -3.4, 14.4, -3.6, 16.6, -1.3, 16.8, 1.4, 18, 4, 16, 5.2, 13.6, 5.1, 12.2, 3.8, 13.2, 1.4), poly("#c9d0d2", 18, 4, 16, 5.6, 13.6, 5.6, 12, 4, 13.8, 4.6, 16, 4.6), tube(N, 0, 1.2, .2, 1.1), vis(15, 0)], // pic d'un côté, tranchant de l'autre
  weapon_fiorina_lead: [tube(A, 0, 12, 0, .6), tube(N, 0, 4, 0, .9), tige(A, .5, 11.4, 0, 12.4, -3, 17, -3, 18, -.8), lueur("#ff7a22", 15, -.8, 3.4), poly("#33383a", 11.6, -1.4, 18.4, -1.4, 17.6, 2.6, 16.2, 3.8, 13.8, 3.8, 12.4, 2.6), poly("#ff9c3a", 11.8, -1.8, 19, -1.8, 18.2, -.8, 12.2, -.8), poly("#ffe08a", 13, -1.6, 16, -1.6, 15.4, -1.1, 13.4, -1.1), tige("#ff9c3a", .5, 18.8, -1.2, 19.4, .8, 19.2, 2.4)], // poche de coulée
  // Alien Resurrection (1997)
  weapon_johner_gun: [...poignee(3.2, 1.4, B), poly(B, 0, -.6, 4, -1.5, 4.6, 1, 2.8, 1.6, .6, 3, 0, 2.6), tube(G, 8.4, 19, -1.5, .75), tube(G, 8.4, 19, .4, .75), poly(N, 13, -2.4, 14, -2.4, 14, 1.3, 13, 1.3), tube(N, 18, 19.2, -1.5, .95), tube(N, 18, 19.2, .4, .95), boite(A, 4, 9.4, 2, 2), verre(G, 6.6, .2, 1.2), vis(6.6, .2), tige(G, .45, 4.4, -2.2, 3.6, -3.4)],
  weapon_auriga_pistol: [...pistolet(G, 10.4, "#3a4043"), poly("#3a4043", 5.6, .6, 9.4, .6, 9.2, 2.2, 5.8, 2.2), verre(R, 9.3, 1.4, .4)],
  weapon_christie_sleeve_guns: [-2.7, 2.7].flatMap(y => [tige(A, .5, 0, y, 4, y), poly(N, 1, y - 1.2, 4.6, y - 1.2, 4.6, y + 1.2, 1, y + 1.2), poly(G, 3.6, y - 1, 8.4, y - .9, 8.4, y + .6, 3.6, y + .8), fente(5.4, y - .5, 1.4), tube(N, 8.2, 9.2, y - .2, .5), tige(J, .35, 1.6, y + 1.1, 1.6, y - 1.1)]), // rails d'avant-bras
  weapon_auriga_rifle: [...crosse("#3d464b", 0, 5), ...poignee(5, 1.4), ...courbe3(9.4, 1.4, 3.6), boite("#4c565c", 4.6, 12.4, 1.8, 1.8), poly("#3d464b", 12, -1.9, 16, -1.5, 16, 1, 12, 1.4), fente(12.8, -.6, .9, 1.2), fente(14.3, -.6, .9, 1.2), canon(15.8, 19), ...frein(19.8), poly(N, 5.6, -2.1, 6.4, -4, 11, -4, 11.8, -2.1), fente(7, -3.3, 3.4, .6), fente(7, -1, 2.4)],
  weapon_auriga_flamethrower: lanceFlammes("#53595c", O, 19, [tube(O, 6.4, 12.6, 4.7, .9), poly(N, 4, -2, 4.8, -3.4, 11, -3.4, 11.8, -2)]),
  // Prometheus (2012), Covenant (2017)
  weapon_prometheus_carbine: [poly("#c4c8c5", 0, -1.6, 5.4, -1.6, 5, .6, 3.6, .8, 2.6, 2.6, 0, 2.6), fente(1.6, -.4, 2, 1.2), ...poignee(5.2, 1.3), ...chargeur(9, 1.2, 3.2, 2.2, .5, N), poly("#d4d8d5", 4.8, -2.2, 13.6, -2.2, 16, -.8, 16, .8, 12, 1.6, 4.8, 1.6), poly(O, 6, -1.4, 10.6, -1.4, 10.2, -.8, 6, -.8), canon(15.6, 18.6, -.2), ...frein(19, -.2, .85), poly(N, 6.4, -2.3, 7, -3.4, 10, -3.4, 10.6, -2.3), verre("#7fd0f2", 13, -.4, .5)],
  weapon_prometheus_flamethrower: lanceFlammes("#c8cbc7", "#e0e2de", 20, [poly(O, 7.8, -1.8, 9.2, -1.8, 9.2, 1.4, 7.8, 1.4), poly("#c8cbc7", 0, -1.4, 3.4, -1.4, 3.4, .9, 1.4, 2.4, 0, 2.4)]),
  weapon_covenant_rifle: [...crosse("#30363a", 0, 5), ...poignee(5, 1.4), ...chargeur(9.2, 1.4, 3.6, 2.4, .9, "#2a3033"), boite("#3c4346", 4.6, 11.8, 1.8, 1.8), poly("#30363a", 11.4, -1.7, 17, -1.7, 17, .9, 11.4, 1.3), bagues(12, 16.6, -.4, 1.1, 6), canon(16.8, 19.4), ...frein(20.2, -.6, .8), ...rail(5.2, 16.6, -2), ...lunette(6, 10.8, -4), poly(N, 13, 1, 14.2, 1, 13.8, 3.6, 12.8, 3.6)],
  // Alien: Isolation (2014)
  weapon_seegson_revolver: revolver("#5b6468", 12.4),
  weapon_bolt_gun: [...poignee(3, 1.8), poly(J, 1, -2.2, 8.6, -2.2, 10.6, -1, 10.6, 1.4, 8.6, 2.2, 1, 2.2), poly(N, 1.6, -2.3, 3.4, -2.3, 3.4, 2.1, 1.6, 2.1), fente(4.6, -1.2, 3, .8), tube(A, 10.2, 14, 0, 1.3), bagues(10.6, 13.6, 0, 1.3, 3), tube(G, 13.8, 16.6, 0, .55), poly(N, 7, 2, 9, 2, 9, 4.8, 7.4, 4.8), tube(R, 0, 1.4, 0, 1.3), vis(8.6, 1.2), vis(8.6, -1.4)],
  weapon_sevastopol_shotgun: pompe("#4b5459", [...crosse(B, 0, 4.4)], 19.6),
  weapon_sevastopol_flamethrower: lanceFlammes("#8d7b5c", O, 18, [tige(A, .6, 3.6, -1.6, 4.6, -3.6, 9.4, -3.6, 10.4, -1.6), verre("#d8d2b4", 9.6, 3.2, .7)]),
  weapon_maintenance_jack: [tube(J, 0, 5.4, 0, 1.2), bagues(.8, 5, 0, 1.2, 5), tube(A, 5.2, 14, 0, .85), tube(N, 9, 10.4, 0, 1.2), poly(G, 13.4, -1.2, 14.6, -3, 17.8, -3, 18.4, -1.6, 16.2, -1.4, 16.2, 1.4, 18.4, 1.6, 17.8, 3, 14.6, 3, 13.4, 1.2), vis(14.8, 0)], // mâchoire ouverte
  weapon_ion_torch: [...poignee(3, 1.5), tube(N, 0, 1.6, 0, 1.4), poly(R, 1.2, -1.8, 8, -1.8, 9.4, -.9, 9.4, .9, 8, 1.8, 1.2, 1.8), fente(3, -.9, 3.4, .8), tube(G, 9.2, 11.4, 0, .9, .6), tube(N, 11.2, 12.2, 0, .8), tige("#d8c25a", .4, 2, 1.8, 1, 4, 4.8, 5.4, 8.4, 1.6), lueur("#a9e4ff", 12.8, 0, 1.8), poly("#dff6ff", 12.1, -.45, 14.6, 0, 12.1, .45), verre("#7fe08a", 7.6, -.6, .45)],
  weapon_molotov: [lueur(O, 15.6, 0, 2.8), poly("#5d7a4a", 2.6, -1.8, 3.2, -2.2, 8.6, -2.2, 10.4, -.9, 13, -.8, 13, .8, 10.4, .9, 8.6, 2.2, 3.2, 2.2, 2.6, 1.8), poly("#a98a3c", 3.2, -.2, 9.2, -.2, 8.4, 1.8, 3.4, 1.8), tige("#dcefc8", .4, 3.6, -1.5, 8.4, -1.5, 9.8, -.6), poly("#d8d0bc", 5, -2.2, 7.6, -2.2, 7.6, 2.2, 5, 2.2), poly("#cfc4a8", 12.4, -.9, 14.4, -1.2, 14.8, .9, 12.6, .9), poly(O, 14, -1.1, 16, -2, 18.2, -.4, 16.4, .2, 16.8, 1.3, 14.2, .9), poly("#ffd37a", 14.4, -.5, 16.4, -.4, 14.8, .5)],
  weapon_pipe_bomb: [tube(A, 3.6, 13.4, 0, 1.6), tube(G, 3, 5, 0, 2.1), tube(G, 12, 14, 0, 2.1), bagues(3, 5, 0, 2.1, 3), bagues(12, 14, 0, 2.1, 3), poly(R, 6.8, -2, 10.4, -2, 10.4, 2, 6.8, 2), poly(N, 7.4, -1.2, 9.8, -1.2, 9.8, .6, 7.4, .6), tige("#7fe08a", .5, 7.9, -.3, 9.3, -.3), tige(J, .35, 10.2, -1, 11.6, -2.8, 13, -1.8), tige(R, .35, 7, 1.4, 5.4, 3, 4, 1.8)],
  // Colonial Marines (2013), Fireteam Elite (2021), Dark Descent (2023), univers étendu
  weapon_m39_smg: [...crosseFil(4), ...poignee(3.6, 1.4), ...chargeur(7.8, 1.3, 4.6, 1.8, 0, N), boite(K, 3, 11.2, 1.7, 1.7), bagues(9.4, 11, -.4, 1.2, 3), canon(11, 13), tube(N, 12.4, 14.4, -.6, .9), ...rail(4, 10.2, -1.9), poly(N, 10, 1.2, 11, 1.2, 10.8, 3.2, 9.9, 3.2), fente(5, -1, 2)],
  weapon_mk221: [...crosse(N, 0, 5), ...poignee(4.8, 1.8), verre(A, 9, 2.4, 2.4), bagues(7.6, 10.4, 2.4, 1.6, 4), vis(9, 2.4), boite(K, 4.4, 12, 1.9, 1.9), tube(A, 11.6, 17, -.7, 1.1), tube(N, 12.4, 15.6, .8, 1), bagues(12.6, 15.4, .8, 1, 4), tube(N, 16.2, 17.6, -.7, 1.4), fente(6, -1.1, 3, .8)], // barillet sous le boîtier
  weapon_nsg23: [poly("#3f454f", 0, -1.6, 4.8, -1.8, 4.8, 1, 3, 1.2, 1.6, 2.8, 0, 2.8), ...poignee(4.8, 1.4), ...chargeur(8.8, 1.4, 3.4, 2.8, .4, N), poly("#4f5560", 4.4, -2, 12.8, -2, 17, -1.2, 17, .6, 12, 1.7, 4.4, 1.7), fente(13, -.9, 3, .7), canon(16.6, 18), ...frein(18.8, -.4, .85), poly(N, 5.6, -2, 6.2, -3.6, 9.8, -3.6, 11, -2), verre("#ff6a4a", 9.4, -2.9, .5), tige("#8b93a3", .35, 5, -1, 11.4, -1)],
  weapon_m4ra: [...crosse(K), ...poignee(5.2, 1.4), ...chargeur(9.4, 1.4, 3, 2.4), boite(K, 4.8, 12.6, 1.7, 1.8), poly(K, 12.2, -1.5, 17, -1.3, 17, .9, 12.2, 1.3), bagues(13, 16.6, .2, .8, 5), canon(16.8, 20.4), ...frein(21, -.6, .8), ...lunette(6, 12, -3.8), fente(6.8, -.9, 2.4)],
  weapon_88mod4: [...pistolet("#30363a", 9.6, "#23282b"), ...rail(4.4, 8.4, 1.6), tige(G, .3, 2, -1.8, 8.6, -1.7)],
  weapon_m4a3: pistolet("#596267", 9.2, "#6a4a30"),
  weapon_m5_rpg: [...poignee(7, 1.8), tube(K, 1.6, 17, -.2, 1.7), tube(N, 0, 2.4, -.2, 2.7, 1.7), tube(N, 5, 7.4, -.2, 2), tube(N, 13.6, 15, -.2, 2), poly(A, 16.6, -1.2, 18.6, -2.4, 21, -2.2, 24, -.2, 21, 1.8, 18.6, 2, 16.6, .8), tige(R, .5, 19.4, -2.2, 19.4, 1.8), poly(N, 11, 1.4, 13, 1.4, 12.6, 4.4, 10.8, 4.4), poly(A, 8.4, -2, 8.8, -4.2, 11.4, -4.2, 11.8, -2), verre("#8fc7e4", 11.2, -3.3, .55)], // ogive saillante
  weapon_m37a2: pompe(K, [...crosse(N, 0, 4.4), ...poignee(4, 1.6)], 20, "#2f3538"),
  weapon_m41a_mk2: [...crosseFil(4.6), ...poignee(4.6, 1.6), ...chargeur(8.4, 1.5, 3.4, 1.9, .5, N), poly(K, 3.8, -2.2, 11, -2.2, 12.4, -1.6, 12.4, 1.7, 3.8, 1.7), poly("#2c3235", 11.8, -1.8, 16.8, -1.5, 16.8, 2.4, 11.8, 2.4), tube(A, 15.6, 18.2, 1.3, .95), tube(N, 12.4, 15.6, 1.4, .8), bagues(12.4, 15.6, 1.4, .8, 5), canon(16.4, 19), poly(K, 4.6, -2.2, 5.6, -3.4, 10.4, -3.4, 11.4, -2.2), poly(R, 7, -.7, 8.8, -.7, 8.8, .3, 7, .3), ...frein(19.6, -.6, .75)], // lance-grenades sous le canon, compteur
  weapon_m41a2: [...crosse("#3b444c", 0, 4.8), ...poignee(4.6, 1.6), ...chargeur(8.4, 1.5, 3.8, 2, .5, N), poly("#586470", 3.8, -2.2, 12.6, -2.2, 12.6, 1.7, 3.8, 1.7), poly("#38414a", 12.2, -1.9, 17, -1.5, 17, 2.2, 12.2, 2.2), tube(N, 13, 17.8, 1.2, .9), canon(16.6, 19), ...rail(4.6, 16.4, -2.2), poly(N, 6, -2.8, 6.4, -4.4, 9.4, -4.4, 9.8, -2.8), verre("#ff6a4a", 9.2, -3.7, .5), poly(R, 7, -.7, 8.8, -.7, 8.8, .3, 7, .3), fente(13, -.9, 2.8, .7), ...frein(20, -.6, .85)],
  weapon_kramer_magnum: [...pistolet("#a6afb3", 12, "#2a2f32"), poly(N, 7, -2.4, 11.4, -2.3, 11.4, -1.7, 7, -1.8), fente(9, -1.4, .8, .5), fente(10.4, -1.4, .8, .5)],
  weapon_kramer_ar: [...crosse(N, 0, 4.8), ...poignee(4.8, 1.4), ...courbe3(8.6, 1.4, 3.4, 2.4, "#333a42"), boite("#4e5660", 4.4, 12, 1.7, 1.8), tube(N, 11.8, 16.6, -.2, 1.35), bagues(12, 16.4, -.2, 1.35, 8), canon(16.4, 18.4), ...frein(19), poly(N, 5, -2, 5.6, -3.2, 11, -3.2, 11.6, -2), guidon(15.4, -1.4), fente(6.4, -1, 2.2)],
  weapon_type88_har: [...crosse(B, 0, 5.2), ...poignee(5, 1.8, B), ["o", "#54463a", 9.6, 3.2, 2.6], ["o", N, 9.6, 3.2, 1], boite("#6a5848", 4.8, 12.8, 2.1, 2), poly(B, 12.4, -1.8, 17, -1.4, 17, .8, 12.4, 1.4), canon(16.6, 21, -.7, .75), ...frein(21.6, -.7, 1.1), tube(A, 12.6, 18.4, -2, .45), guidon(19, -1.2), fente(6.4, -1.2, 3, .8), vis(5.6, 1.2), vis(12, 1.2)], // tambour
  weapon_m42a3: [...crosse(K), poly(N, 1.4, -2.4, 4.6, -2.4, 4.6, -1.4, 1.4, -1.4), ...poignee(5.2, 1.4), ...chargeur(9.8, 1.4, 2.4, 3), boite(K, 4.8, 13.4, 1.7, 1.8), poly("#3f4638", 13, -1.6, 18, -1.3, 18, .8, 13, 1.4), fente(13.8, -.6, 1), fente(15.6, -.6, 1), canon(17.8, 23.6), tube(N, 21.6, 25.2, -.6, 1.05), bagues(22, 24.8, -.6, 1.05, 4), ...rail(5.4, 17.6, -1.9), ...lunette(5.8, 13.4, -4.2), tige(A, .45, 17, .8, 15.4, 4.8), tige(A, .45, 17, .8, 19, 4.8)],
  weapon_ocap91_volcan: lanceFlammes(A, R, 19, [tube(R, 6.4, 12.6, 4.6, 1), ...crosse(N, 0, 3.6), poly(N, 5, -2, 6, -3.2, 10, -3.2, 11, -2)]),
  weapon_dt57_medved: [...crosse("#4a443c", 0, 4.6), ...poignee(4.4, 1.9), ...chargeur(8, 1.8, 3.8, 3.2, .2, N), poly("#6e665c", 4, -2.4, 11.6, -2.4, 12.6, -1.4, 12.6, 2, 4, 2), tube(A, 12, 17, -.7, 1.3), tube(N, 16, 17.8, -.7, 1.7), poly("#4a443c", 12.2, .4, 16, .4, 15.6, 2, 12.2, 2), fente(6, -1.4, 3.4, 1), vis(5, 1.2), vis(11.4, 1.2), guidon(15, -2)],
  weapon_l33_pike: [poly("#5c6a62", 0, -1.4, 5.2, -1.5, 5.2, .9, 3, 1, 3, 2, .8, 2.8, 0, 2.8), fente(1.4, -.4, 2.2, 1), ...poignee(5, 1.4), ...chargeur(9, 1.4, 3.2, 2.2, .7, N), boite("#5c6a62", 4.8, 12.6, 1.8, 1.8), poly("#46524b", 12.2, -1.6, 18, -1, 18, .8, 12.2, 1.3), fente(13, -.6, 4, .5), canon(17.8, 21), ...frein(21.8, -.6, 1), ...lunette(6.4, 11.4, -3.9), guidon(17, -1)],
  weapon_xm99a: [poly(N, 0, -2, 5.4, -2.2, 5.4, 1.4, 3.4, 1.4, 2, 3, 0, 3), ...poignee(5.4, 1.9), poly(K, 4.8, -2.6, 14.6, -2.6, 16, -1.4, 16, 1.4, 14.6, 2.2, 4.8, 2.2), lueur("#7fd0f2", 11, -.3, 2.8), poly("#1b3340", 7.6, -1.4, 14.2, -1.4, 14.2, .8, 7.6, .8), tige("#7fd0f2", .7, 8, -.3, 13.8, -.3), tige("#e4f8ff", .3, 8, -.3, 13.8, -.3), tige(G, .5, 9.6, -1.5, 9.6, .9), tige(G, .5, 12, -1.5, 12, .9), tube(A, 15.6, 19, -1.3, .55), tube(A, 15.6, 19, .9, .55), tube(N, 18.4, 20.4, -1.3, .8), tube(N, 18.4, 20.4, .9, .8), verre("#c9f0ff", 19.8, -.2, .6), tige(N, .6, 5.6, 2.2, 7.4, 4.6, 12, 2.2)], // cellule à plasma
  weapon_ak4047: [...crosse(B, 0, 5.4), ...poignee(5, 1.5, B), ...courbe3(8.8, 1.5, 3.8, 2.6, "#3a3431"), boite("#5a4a3d", 4.8, 12.4, 1.7, 1.8), tube(B, 12.2, 16.4, 0, 1.25), tube(A, 12.2, 17.4, -1.6, .5), canon(16.2, 20, -.6, .5), ...frein(20.6, -.6, .75), guidon(17.6, -1), poly(N, 11.4, -2, 11.8, -3, 12.8, -3, 13, -2), fente(6.6, -1, 2.6), tige(G, .4, 9, -.8, 10.4, -.6)]
});

// Arête éclairée si elle regarde le haut, sombre si elle regarde le bas : biseau sans dégradé.
function tracerArme(ctx, pieces) {
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  const ligne = (q, ferme) => { ctx.beginPath(); ctx.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) ctx.lineTo(q[i], q[i + 1]); if (ferme) ctx.closePath(); };
  const remplir = (q, c) => { ligne(q, true); ctx.fillStyle = c; ctx.fill(); }, trait = (q, c, w, ferme) => { ligne(q, ferme); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
  const rond = (x, y, r, c) => { ctx.beginPath(); ctx.ellipse(x, y, r, r, 0, 0, TAU); ctx.fillStyle = c; ctx.fill(); };
  const cyl = (a, b, y, r, r2, k = 1, d = 0) => [a, y - r * d - r * k, b, y - r2 * d - r2 * k, b, y - r2 * d + r2 * k, a, y - r * d + r * k];
  for (const [t, c, x, y, r] of pieces) if (t === "g") for (const k of [1, .7, .42]) rond(x, y, r * k, c + "38");
  for (const [t, c, ...q] of pieces) { // cerne commun : une seule silhouette
    if (t === "p") trait(q[0], NOIR, 1, true);
    else if (t === "t") trait(cyl(...q), NOIR, 1, true);
    else if (t === "l") trait(q[1], NOIR, q[0] + .7);
    else if (t === "o") rond(q[0], q[1], q[2] + .5, NOIR);
  }
  for (const [t, c, ...q] of pieces) {
    if (t === "p") {
      const P = q[0], n = P.length; let aire = 0;
      for (let i = 0; i < n; i += 2) aire += P[i] * P[(i + 3) % n] - P[(i + 2) % n] * P[i + 1];
      trait(P, mele(c, NOIR, .75), .3, true); remplir(P, c);
      for (let i = 0; i < n; i += 2) {
        const [x, y, X, Y] = [P[i], P[i + 1], P[(i + 2) % n], P[(i + 3) % n]], l = Math.hypot(X - x, Y - y) || 1, s = Math.sign(aire), nx = (Y - y) / l * s, ny = -(X - x) / l * s, w = Math.min(.55, l * .3);
        const f = -ny * .8 + -nx * .2; // lumière du haut, un peu de l'arrière
        remplir([x, y, X, Y, X - nx * w - (X - x) / l * w * .5, Y - ny * w - (Y - y) / l * w * .5, x - nx * w + (X - x) / l * w * .5, y - ny * w + (Y - y) / l * w * .5], f > 0 ? mele(c, BLANC, f * .42) : mele(c, NOIR, -f * .5));
      }
      if (c === B) { const xs = P.filter((_, i) => !(i % 2)), ys = P.filter((_, i) => i % 2), a = Math.min(...xs), b = Math.max(...xs), m = (Math.min(...ys) + Math.max(...ys)) / 2; if (b - a > 3) for (const d of [-.5, .1]) trait([a + (b - a) * .3, m + d - .3, a + (b - a) * .6, m + d - .5, b - .8, m + d - .6], "#2d190c90", .18); } // veines
    } else if (t === "t") for (const [k, d, f] of tons(c)) remplir(cyl(...q, k, d), f);
    else if (t === "b") { const [a, b, y, r, n] = [c, ...q]; for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + .5) / n; trait([x, y - r * .8, x, y + r * .8], "#00000080", .28); trait([x + .28, y - r * .75, x + .28, y - r * .1], "#ffffff38", .18); } }
    else if (t === "e") { const [x, y, l, h] = [c, ...q]; remplir([x, y, x + l, y, x + l, y + h, x, y + h], "#080b0d"); trait([x, y + h + .08, x + l, y + h + .08], "#ffffff40", .16); }
    else if (t === "v") { rond(c, q[0], .36, "#0a0d0f"); rond(c - .06, q[0] - .08, .22, "#aab3b6"); }
    else if (t === "o") { rond(q[0], q[1], q[2], mele(c, NOIR, .35)); rond(q[0], q[1] - q[2] * .1, q[2] * .78, c); rond(q[0] - q[2] * .25, q[1] - q[2] * .35, q[2] * .3, mele(c, BLANC, .6)); }
    else if (t === "l") { trait(q[1], mele(c, NOIR, .3), q[0]); trait(q[1].map((v, i) => i % 2 ? v - q[0] * .18 : v), mele(c, BLANC, .25), q[0] * .4); }
  }
}

// Dans le repère du porteur, déjà tourné vers la visée. `depart` : distance de la main au centre du corps.
// `cap` : visée ; vers la gauche, l'arme est retournée pour garder la poignée en bas.
const FIN = 6, HAUT_ARME = 8, LONG_ARME = 28; // image en cache : 6 px par unité
const ECHELLE_ARME = 1.5; // même largeur en jeu que les sprites d'armes peints (30 à 40 px pour un fusil)
export function dessinerProfilArme(ctx, id, depart, cap = 0) {
  const pieces = Object.hasOwn(PROFILS_ARMES, id) ? PROFILS_ARMES[id] : null;
  if (!pieces) return false;
  const sol = groundScale(contextProjection(ctx)), x = Math.cos(cap), y = Math.sin(cap) * sol;
  ctx.save();
  if (sol !== 1) { ctx.rotate(-cap); ctx.scale(1, 1 / sol); ctx.rotate(Math.atan2(y, x)); } // trois quarts : direction au sol, épaisseur non écrasée
  ctx.scale(Math.hypot(x, y), 1); ctx.translate(depart, 0); // raccourci quand l'arme pointe vers la caméra
  ctx.scale(ECHELLE_ARME, x < 0 ? -ECHELLE_ARME : ECHELLE_ARME);
  imageArme(ctx, id, pieces);
  ctx.restore();
  return true;
}
// Pièces d'une arme dans leur repère (1 unité = 1), depuis une image dessinée une seule fois.
export function imageArme(ctx, id, pieces) {
  if (typeof OffscreenCanvas === "undefined") return tracerArme(ctx, pieces);
  let image = poses.get("arme|" + id);
  if (!image) {
    image = new OffscreenCanvas(LONG_ARME * FIN, HAUT_ARME * 2 * FIN);
    const c = image.getContext("2d"); c.scale(FIN, FIN); c.translate(1, HAUT_ARME); tracerArme(c, pieces);
    poses.set("arme|" + id, image);
  }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, -1, -HAUT_ARME, LONG_ARME, HAUT_ARME * 2);
}
// Dernier recours de la vue : arme sans sprite pour cette caméra et sans tracé de lot (armes v1.25).
export function drawArmeProfil(ctx, run) {
  const p = run?.p;
  if (!p || !Object.hasOwn(PROFILS_ARMES, run.weaponId)) return false;
  ctx.save(); ctx.translate(p.x, p.y);
  const cap = Number.isFinite(p.marineHeading) ? p.marineHeading : Number.isFinite(p.angle) ? p.angle : 0;
  ctx.rotate(cap);
  dessinerProfilArme(ctx, run.weaponId, (p.r ?? 8) * .6, cap);
  ctx.restore();
  return true;
}
