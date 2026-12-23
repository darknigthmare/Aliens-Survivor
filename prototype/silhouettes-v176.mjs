// v1.76 — Anatomie par espèce et profils d'armes, tracés par code (dessin seul, aucune règle de jeu).
// Remplace, quand aucun sprite n'existe pour la vue demandée, les polygones BLOCKOUT et la silhouette unique.
// Tracés originaux : aucun photogramme ni modèle copié. Chaque trait distinctif porte sa source dans
// docs/bible/213_V176_FIDELITE_FRANCHISE.md ; « verifie: false » = de mémoire, à contrôler sur l'œuvre.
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
const mele = (a, b, f) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");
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
function plume(ctx, r, cote = 1, lum = 0) { // cote −1 : tracé vers la gauche, sans miroir du contexte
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
function pose(ctx, cle, r, tick, demi, haut, bas, tracer) {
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
const DEBOUT = {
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
    const pas = Math.sin(t * .28) * .32, sol = A.tronc ? 1.75 : 0, k = A.k, T = A.tenue, y = v => v + sol; // tronc : posé au sol
    const B = A.bas ?? T, CUIR = "#24282b", dur = !!A.casque || A.lourd; // dur : plaques et genouillères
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
    manche(.12, mainL, ombre(T), ombre(A.peau));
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
    manche(-.04, mainP, T, A.peau);
    p.oeuf(-.1, y(-2.98), .17 * k, .15, dur ? mele(T, A.clair, .35) : T, A.fond); if (dur) p.trait([-.2 * k, y(-3.04), 0, y(-3.08)], A.clair, .045); // épaulière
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

// ---- Armes : profil en pièces [début, longueur, hauteur, décalage, couleur], en px, canon vers +x -------------
const N = "#171b1d", A = "#4b5459", G = "#838d91", B = "#7b4d2c", K = "#5d6650", O = "#c9672b", J = "#d8a52c", R = "#a3372c";
const fusil = (c, crosse, long, plus = []) => [[0, 5, 3, 0, crosse], [4, 9, 4, 0, c], [12, long - 12, 1.6, -.4, N], ...plus];
const flamme = (c, long, plus = []) => [[0, 5, 2.6, 0, N], [4, 8, 4.2, 0, c], [12, long - 12, 2, 0, A], [long - 1, 2.4, 3.4, 0, N], ...plus];
const poing = (c, long, plus = []) => [[0, 3, 3.6, .8, N], [1, long - 1, 2.4, -.4, c], [3, 1.6, 1, 1.2, N], ...plus];
export const PROFILS_ARMES = Object.freeze({
  // Aliens (1986) et équipement des Marines
  weapon_ithaca37: [[0, 4, 3, .6, B], [4, 5, 3.4, 0, N], [9, 10, 1.7, -.7, A], [10, 5, 2.4, .9, B]], // canon et crosse courts, garde-main en bois
  weapon_u1_launcher: [[0, 4, 2.6, 0, N], [4, 5, 3.6, 0, A], [9, 6, 3.4, 0, K], [10, 3, 4.2, 0, N]],
  weapon_m42a: fusil(K, K, 24, [[6, 6, 1.8, -2.6, N], [22, 3, 2.4, -.4, N]]),
  weapon_m83_sadar: [[0, 22, 5, 0, K], [0, 1.6, 6, 0, N], [20.5, 1.6, 6, 0, N], [8, 3, 3, 3.4, N], [11, 3, 2, -3.2, N]],
  weapon_m41ae2: fusil(K, N, 22, [[8, 6, 5, 0, A], [15, 1, 5, 0, N]]),
  weapon_combat_knife: [[0, 4, 2.2, 0, N], [4, 1, 4.4, 0, A], [5, 7, 2, 0, G], [11.5, 1.6, 1, .4, "#dbe2e4"]],
  weapon_backup_pistol: poing(A, 9),
  weapon_hand_welder: [[0, 6, 3, 0, J], [6, 3, 2, 0, A], [9, 2, 1.2, 0, G], [11, 1.4, 1.6, 0, "#a9e4ff"]],
  weapon_power_loader: [[0, 9, 8, 0, J], [2, 1.6, 8, 0, N], [5.2, 1.6, 8, 0, N], [9, 6, 2.4, -3, A], [9, 6, 2.4, 3, A], [14, 1.6, 3.4, -2.2, N], [14, 1.6, 3.4, 2.2, N]],
  // Alien (1979)
  weapon_nostromo_incinerator: flamme("#6a6d62", 19, [[5, 7, 2.6, 3, "#8a8d80"], [17, 1.4, 1.4, 2, O]]),
  weapon_cattle_prod: [[0, 6, 2.8, 0, A], [6, 13, 1.2, 0, G], [18.5, 2.4, .8, -1.1, J], [18.5, 2.4, .8, 1.1, J]], // deux électrodes
  weapon_harpoon_gun: [[0, 4, 3, .6, N], [3, 10, 3.2, 0, "#b7b08f"], [13, 7, 1, 0, G], [19, 2, 2.6, 0, G]],
  // Alien³ (1992) : aucune arme à feu
  weapon_fiorina_torch: [[0, 12, 1.8, 0, B], [12, 4, 3.4, 0, "#5b4a3b"], [15, 3, 3.8, 0, O], [17, 2, 2, 0, "#ffd37a"]],
  weapon_fiorina_axe: [[0, 15, 1.7, 0, B], [13, 3.4, 6.4, 1, R], [13.4, 2.6, 1.4, 4.4, G]],
  weapon_fiorina_lead: [[0, 11, 1.4, 0, A], [11, 6, 6, 0, N], [12, 4, 4, 0, "#ff9c3a"]], // poche de coulée
  // Alien Resurrection (1997)
  weapon_johner_gun: [[0, 4, 3.2, .4, B], [4, 5, 4, 0, A], [9, 9, 1.4, -1, G], [9, 9, 1.4, 1, G]],
  weapon_auriga_pistol: poing(G, 10),
  weapon_christie_sleeve_guns: [[0, 7, 1.8, -2.6, G], [0, 7, 1.8, 2.6, G], [0, 3, 2.6, -2.6, N], [0, 3, 2.6, 2.6, N]],
  weapon_auriga_rifle: fusil("#4c565c", N, 19, [[6, 5, 1.4, -2.6, N]]),
  weapon_auriga_flamethrower: flamme("#53595c", 18, [[5, 6, 2.4, 3, O]]),
  // Prometheus (2012), Covenant (2017)
  weapon_prometheus_carbine: fusil("#c4c8c5", N, 18, [[5, 6, 1, -1, O]]),
  weapon_prometheus_flamethrower: flamme("#c8cbc7", 19, [[4, 7, 2.6, 3, "#e0e2de"], [8, 1.4, 4.2, 0, O]]),
  weapon_covenant_rifle: fusil("#3c4346", N, 19, [[6, 5, 1.6, -2.6, A]]),
  // Alien: Isolation (2014)
  weapon_seegson_revolver: [[0, 3, 3.4, 1, B], [3, 3, 3.8, 0, A], [6, 5, 1.6, -.8, G]],
  weapon_bolt_gun: [[0, 4, 3.4, .6, N], [4, 7, 4.4, 0, J], [11, 5, 2.4, 0, A], [15.5, 1.6, 1.2, 0, G]],
  weapon_sevastopol_shotgun: [[0, 5, 3, .6, B], [5, 4, 3.4, 0, A], [9, 9, 1.7, -.7, N], [10, 5, 2.4, .9, B]],
  weapon_sevastopol_flamethrower: flamme("#8d7b5c", 17, [[5, 6, 2.6, 3, O]]),
  weapon_maintenance_jack: [[0, 5, 2.8, 0, J], [1.4, 1, 2.8, 0, N], [5, 9, 1.8, 0, A], [13.5, 3, 5, 0, G]],
  weapon_ion_torch: [[0, 5, 3.4, 0, N], [5, 4, 3.8, 0, R], [9, 2.4, 1.8, 0, G], [11.4, 1.6, 1.4, 0, "#a9e4ff"]],
  weapon_molotov: [[4, 6, 4, 0, "#5d7a4a"], [10, 3, 1.8, 0, "#7f9c69"], [13, 2.4, 2, 0, O]],
  weapon_pipe_bomb: [[4, 9, 3.2, 0, A], [4, 1.6, 4, 0, G], [11.6, 1.6, 4, 0, G], [7, 2.6, 4, 0, R]],
  // Colonial Marines (2013), Fireteam Elite (2021), Dark Descent (2023), univers étendu
  weapon_m39_smg: [[0, 4, 2.4, 0, N], [3, 8, 4, 0, K], [11, 3, 1.6, 0, N], [6, 2, 3.4, 3, N]],
  weapon_mk221: fusil(K, N, 17, [[5, 4, 5, 1, N], [12, 5, 2.8, 0, A]]),
  weapon_nsg23: fusil("#4f5560", N, 18, [[5, 6, 1.4, -2.6, N]]),
  weapon_m4ra: fusil(K, K, 20, [[6, 5, 1.8, -2.8, N]]),
  weapon_88mod4: poing("#30363a", 9),
  weapon_m4a3: poing(A, 8),
  weapon_m5_rpg: [[0, 20, 3.8, 0, K], [0, 3, 5.4, 0, N], [17, 5, 5, 0, A], [8, 2, 3, 3, N]],
  weapon_m37a2: [[0, 5, 3, .4, N], [5, 4, 3.6, 0, K], [9, 10, 1.7, -.7, A], [10, 5, 2.6, .9, N]],
  weapon_m41a_mk2: fusil(K, N, 18, [[11, 5, 4.6, .4, N], [7, 1.6, 1.6, 0, R]]),
  weapon_m41a2: fusil("#586470", N, 18, [[11, 5, 4.6, .4, N], [7, 1.6, 1.6, 0, R]]),
  weapon_kramer_magnum: poing(G, 11, [[3, 3, 3.6, 0, A]]),
  weapon_kramer_ar: fusil("#4e5660", N, 18),
  weapon_type88_har: fusil("#6a5848", N, 20, [[6, 6, 5, .8, "#54463a"]]),
  weapon_m42a3: fusil(K, N, 24, [[6, 6, 1.8, -2.6, N], [22, 3, 2.6, -.4, N]]),
  weapon_ocap91_volcan: flamme(A, 18, [[4, 7, 3, 3.2, R]]),
  weapon_dt57_medved: [[0, 4, 3, .4, N], [4, 7, 4.8, 0, "#6e665c"], [11, 6, 2.6, -.4, N], [6, 3, 3, 3.4, N]],
  weapon_l33_pike: fusil("#5c6a62", N, 21, [[7, 5, 1.6, -2.6, N], [19, 2.4, 2.4, -.4, N]]),
  weapon_xm99a: [[0, 5, 4, 0, N], [5, 10, 5, 0, K], [8, 5, 1.6, 0, "#7fd0f2"], [15, 5, 2.6, 0, A]],
  weapon_ak4047: fusil("#5a4a3d", B, 19, [[8, 2.4, 4, 3, N], [13, 4, 2.4, 0, B]])
});

// Dans le repère du porteur, déjà tourné vers la visée. `depart` : distance de la main au centre du corps.
export function dessinerProfilArme(ctx, id, depart) {
  const pieces = Object.hasOwn(PROFILS_ARMES, id) ? PROFILS_ARMES[id] : null;
  if (!pieces) return false;
  const passe = (marge, couleur) => { for (const [a, l, e, y, c] of pieces) { ctx.beginPath(); ctx.rect(depart + a - marge, y - e / 2 - marge, l + marge * 2, e + marge * 2); ctx.fillStyle = couleur ?? c; ctx.fill(); } };
  passe(.7, "#0b0e10"); passe(0);
  const r = (x, y, l, h, c) => { ctx.beginPath(); ctx.rect(depart + x, y, l, h); ctx.fillStyle = c; ctx.fill(); };
  for (const [a, l, e, y, c] of pieces) {
    const h = y - e / 2;
    r(a, h + e * .66, l, e * .34, "#00000058"); r(a, h + e * .12, l, e * .2, "#ffffff48"); // dessous dans l'ombre, arête éclairée
    if (c === B) for (const f of [.42, .58]) r(a + .4, h + e * f, l - .8, .22, "#2d190c70"); // veines du bois
    else if (l >= 4 && e >= 3) { r(a + l * .3, h + e * .4, l * .36, e * .16, "#00000090"); for (const f of [.14, .86]) r(a + l * f - .25, h + e * .5, .5, .5, "#ffffff70"); } // fenêtre d'éjection, rivets
    else if (l >= 6) for (let i = 1; i < 4; i++) r(a + l * i / 4, h, .35, e, "#00000060"); // bagues du canon
  }
  return true;
}
// Dernier recours de la vue : arme sans sprite pour cette caméra et sans tracé de lot (armes v1.25).
export function drawArmeProfil(ctx, run) {
  const p = run?.p;
  if (!p || !Object.hasOwn(PROFILS_ARMES, run.weaponId)) return false;
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.rotate(Number.isFinite(p.marineHeading) ? p.marineHeading : Number.isFinite(p.angle) ? p.angle : 0);
  dessinerProfilArme(ctx, run.weaponId, (p.r ?? 8) * .6);
  ctx.restore();
  return true;
}
