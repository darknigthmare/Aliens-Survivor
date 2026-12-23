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

// Plume en unités du rayon de collision : tout tracé reste sous 3 r (marge d'affichage du registre).
function plume(ctx, r, cote = 1) { // cote −1 : tracé vers la gauche, sans miroir du contexte
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const chemin = (pts, ferme) => { ctx.beginPath(); ctx.moveTo(pts[0] * r * cote, pts[1] * r); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] * r * cote, pts[i + 1] * r); if (ferme) ctx.closePath(); };
  return {
    trait(pts, c, w) { chemin(pts); ctx.strokeStyle = c; ctx.lineWidth = w * r; ctx.stroke(); },
    forme(pts, c, bord, w = .07) { chemin(pts, true); ctx.fillStyle = c; ctx.fill(); if (bord) { ctx.strokeStyle = bord; ctx.lineWidth = w * r; ctx.stroke(); } },
    oeuf(px, py, a, b, c, bord, angle = 0, w = .07) { ctx.beginPath(); ctx.ellipse(px * r * cote, py * r, a * r, b * r, angle * cote, 0, TAU); if (c) { ctx.fillStyle = c; ctx.fill(); } if (bord) { ctx.strokeStyle = bord; ctx.lineWidth = w * r; ctx.stroke(); } }
  };
}

function queueDe(p, A, t, depart = -.65, long = 1.75) {
  if (A.queue === "aucune") return;
  const n = 7, pts = [];
  for (let i = 0; i <= n; i++) { const f = i / n; pts.push(depart - f * long, Math.sin(t * .14 - f * 3.2) * .42 * f); }
  for (let i = 0; i < n; i++) p.trait(pts.slice(i * 2, i * 2 + 4), A.fond, .36 * (1 - i / n) + .12);
  for (let i = 0; i < n; i++) p.trait(pts.slice(i * 2, i * 2 + 4), A.peau, .26 * (1 - i / n) + .06);
  for (let i = 1; i < n; i++) p.oeuf(pts[i * 2], pts[i * 2 + 1], .035, .1 * (1 - i / n) + .04, A.clair); // vertèbres
  const X = pts[n * 2], Y = pts[n * 2 + 1];
  p.forme([X + .06, Y - .08, X - .34, Y + .02, X + .06, Y + .1], A.clair, A.fond, .05); // dard
}

function membre(p, A, x0, y0, x1, y1, x2, y2, griffes, w = .17) {
  p.trait([x0, y0, x1, y1, x2, y2], A.fond, w + .1);
  p.trait([x0, y0, x1, y1], A.peau, w); p.trait([x1, y1, x2, y2], A.peau, w * .75);
  p.oeuf(x1, y1, w * .42, w * .42, A.clair);
  if (griffes) for (const d of [-.13, 0, .13]) p.trait([x2, y2, x2 + .2, y2 + d], A.clair, .045);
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
      p.forme([1.75, 0, 1.5, -.42, .75, -.92, .1, -.72, .3, 0, .1, .72, .75, .92, 1.5, .42], P, C, .1);
      for (const y of [-.62, -.3, 0, .3, .62]) p.trait([.4, y * .9, 1.35, y * .5], C + "a0", .06);
      break;
    case "crete": // collerette dirigée vers l'arrière, tête étroite dessous
      p.oeuf(1.45, 0, .5, .22, P, F);
      p.forme([1.75, 0, 1.3, -.34, .5, -.68, -.15, -.52, .02, -.26, -.25, 0, .02, .26, -.15, .52, .5, .68, 1.3, .34], P, C, .08);
      for (const y of [-.42, -.2, 0, .2, .42]) p.trait([.05, y, 1.3, y * .5], C + "90", .055);
      break;
  }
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
    for (const cx of [-.2, .02, .24]) for (const s of [-1, 1]) p.trait([cx, s * .08, cx - .06, s * .33 * k], A.clair + "90", .05); // côtes
    p.trait([-.75, 0, .5, 0], A.clair + "c0", .07); // échine
    if (A.pustules) for (const [a, b, c] of [[-.35, -.2, .17], [-.1, .22, .2], [.2, -.24, .19], [-.5, .15, .13], [.35, .18, .14]]) { p.oeuf(a, b, c, c, "#b9c44a", A.fond, 0, .05); p.oeuf(a - .04, b - .04, c * .4, c * .4, "#eef3a6"); }
    for (let i = 0; i < A.tubes; i++) for (const s of [-1, 1]) { // tubes dorsaux par paires, bout ouvert
      const bx = .22 - i * .42;
      p.trait([bx, s * .16, bx - .42, s * .46], A.fond, .2); p.trait([bx, s * .16, bx - .42, s * .46], A.peau, .12);
      p.oeuf(bx - .42, s * .46, .08, .08, A.fond, A.clair, 0, .05);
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
    p.trait(pts, A.fond, .26); p.trait(pts, A.peau, .17); // queue
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { // huit doigts articulés
      const a = .5 - i * .34, d = Math.sin(t * .42 + i * 1.7 + s) * .12;
      p.trait([a * .7, s * .3, a * 1.5 + d, s * .95, a * 2 + d + .15, s * 1.32], A.fond, .2);
      p.trait([a * .7, s * .3, a * 1.5 + d, s * .95, a * 2 + d + .15, s * 1.32], A.peau, .12);
      p.oeuf(a * 1.5 + d, s * .95, .08, .08, A.clair);
    }
    for (const s of [-1, 1]) p.oeuf(-.42, s * .34, .3, .19, A.peau, A.fond, s * .4); // poches latérales
    p.oeuf(.05, 0, .66, .42, A.peau, A.fond); p.trait([-.5, 0, .55, 0], A.clair, .09);
    for (const X of [-.25, 0, .25]) p.trait([X, -.26, X + .05, 0, X, .26], A.clair + "80", .05);
  },
  humain(p, A, t) {
    const k = A.k, pas = Math.sin(t * .28) * .28;
    if (!A.tronc) for (const s of [-1, 1]) { p.trait([-.1, s * .26, .12 + pas * s, s * .32], A.fond, .36); p.oeuf(.22 + pas * s, s * .32, .24, .14, A.fond); }
    else { p.oeuf(-.5, 0, .4, .5, "#e9ecea90"); for (const y of [-.25, 0, .22]) p.trait([-.3, y, -.85, y * 1.6], "#eef1ef", .07); } // bas du corps arraché, fluide blanc
    if (A.cape) p.forme([.15, -.72 * k, -.75, -.6, -.95, 0, -.75, .6, .15, .72 * k], A.tenue, A.fond);
    p.oeuf(-.02, 0, .4, .8 * k, A.tenue, A.fond); // épaules
    for (const s of [-1, 1]) { p.oeuf(.02, s * .62 * k, .27, .22, A.tenue, A.clair, 0, .06); p.trait([.05, s * .66 * k, .62, s * (A.arme ? .36 : .62)], A.fond, .27); p.trait([.05, s * .66 * k, .6, s * (A.arme ? .36 : .62)], A.tenue, .19); p.oeuf(.68, s * (A.arme ? .34 : .62), .11, .11, A.peau); }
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
function profilTete(p, A, X, Y) {
  const F = A.fond, P = A.peau, C = A.clair;
  switch (A.tete) {
    case "dome": p.oeuf(X, Y, 1.05, .33, P, F, .14); p.oeuf(X - .1, Y - .06, .85, .2, C + "38", null, .14); p.oeuf(X - .15, Y - .17, .6, .045, C + "c0", null, .14); break;
    case "nervure": p.oeuf(X, Y, 1.05, .34, P, F, .14); for (const y of [-.17, -.04, .09]) p.trait([X - .85, Y + y - .08, X, Y + y, X + .6, Y + y + .12], C + "b0", .05); break;
    case "lisse": p.oeuf(X + .15, Y, .68, .34, P, F, .1); p.oeuf(X + .05, Y - .13, .42, .06, C, null, .1); break;
    case "pointe": p.forme([X + .95, Y + .16, X + .5, Y - .2, X - .3, Y - .34, X - 1.35, Y - .42, X - .4, Y + .16, X + .3, Y + .32], P, F); p.trait([X + .4, Y - .1, X - 1, Y - .32], C, .06); break;
    case "crane": p.oeuf(X + .15, Y, .56, .46, P, F); p.oeuf(X, Y - .2, .3, .1, C); p.oeuf(X + .42, Y - .02, .12, .1, F); p.trait([X + .4, Y + .28, X + .66, Y + .22], F, .06); break;
    case "belier": p.oeuf(X + .3, Y + .2, .5, .26, P, F); p.forme([X + .8, Y + .12, X + .3, Y - .45, X - .5, Y - .85, X - .85, Y - .6, X - .55, Y - .05, X - .1, Y + .3], P, C, .1); for (const y of [-.5, -.28, -.05]) p.trait([X - .55, Y + y, X + .4, Y + y * .4], C + "a0", .06); break;
    case "crete": p.oeuf(X + .45, Y + .12, .55, .2, P, F, .2); p.forme([X + .85, Y + .02, X + .2, Y - .42, X - .7, Y - .95, X - 1.15, Y - .78, X - .95, Y - .35, X - 1.1, Y - .1, X - .3, Y + .18], P, C, .08); for (const y of [-.72, -.45, -.18]) p.trait([X - .85, Y + y, X + .45, Y + y * .25], C + "90", .055); break;
  }
  const m = {dome: 1.02, nervure: 1.02, lisse: .8, pointe: .92, crete: .95, belier: .76}[A.tete];
  if (m) p.trait([X + m - .22, Y + .24, X + m, Y + .2], "#dfe7e6", .07); // mâchoire
}
function queueProfil(p, A, X, Y, t) {
  if (A.queue === "aucune") return;
  const o = Math.sin(t * .14) * .15, Q = [X, Y, X - .75, Y + .35, X - 1.35, Y + .25 + o, X - 1.75, Y - .25 + o, X - 1.95, Y - .95 + o];
  for (let i = 0; i < 4; i++) p.trait(Q.slice(i * 2, i * 2 + 4), A.fond, .4 - i * .07);
  for (let i = 0; i < 4; i++) p.trait(Q.slice(i * 2, i * 2 + 4), A.peau, .29 - i * .06);
  for (let i = 1; i < 4; i++) p.oeuf(Q[i * 2], Q[i * 2 + 1], .06, .06, A.clair);
  p.forme([Q[8] - .1, Q[9] + .1, Q[8] - .02, Q[9] - .42, Q[8] + .12, Q[9] + .1], A.clair, A.fond, .05);
}
// Seize poses par boucle, dessinées une seule fois (une horde entière coûte alors une image par corps).
// Toutes les oscillations sont des multiples de BASE : la boucle se referme. Sans OffscreenCanvas : tracé direct.
const BASE = .14, POSES = 16, FINESSE = 36, poses = new Map();
// Lumière du haut, ombre du bas et grain fixe, posés sur le corps seul : il tient mieux à côté des sprites peints.
function matiere(c, w, h) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop";
  const g = c.createLinearGradient(0, 0, w * .3, h);
  g.addColorStop(0, "#dfeaf040"); g.addColorStop(.45, "#00000000"); g.addColorStop(1, "#05080a80");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  let n = 7;
  for (let i = 0; i < 900; i++) { n = n * 16807 % 2147483647; const px = n % w; n = n * 16807 % 2147483647; c.fillStyle = i % 2 ? "#ffffff14" : "#0000002e"; c.fillRect(px, n % h, 2 + i % 5, 1 + i % 3); }
  c.restore();
}
function pose(ctx, cle, r, tick, demi, haut, bas, tracer) {
  if (typeof OffscreenCanvas === "undefined") return false;
  const i = Math.floor(((tick * BASE / TAU) % 1 + 1) % 1 * POSES), k = cle + "|" + i;
  let image = poses.get(k);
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
    queueProfil(p, A, bx - .15, bas, t);
    const jambe = (d, c) => A.digit ? membre(p, c, bx, bas, bx + .5 + d * .6, bas * .6, bx - .15 + d, bas * .3, false, .25) ?? p.trait([bx - .15 + d, bas * .3, bx + .15 + d, 0, bx + .4 + d, 0], c.peau, .12)
      : membre(p, c, bx, bas, bx + .35 + d * .6, bas * .52, bx + d, -.06, false, .25) ?? p.trait([bx + d, -.03, bx + .4 + d, 0], c.peau, .13);
    const bras = (d, c) => q ? membre(p, c, cx, haut + .15, cx - .1 + d * .5, haut * .5, cx + .3 + d, -.05, true, .19) : membre(p, c, cx + .1, haut + .1, cx + .15 - d * .3, haut * .68, cx + .85 - d * .4, haut * .66, true, .16);
    const loin = {...A, peau: A.fond, clair: A.peau}; // membres du fond, assombris
    jambe(-pas, loin); bras(pas, loin);
    p.trait([bx, bas, (bx + cx) / 2 - .06, (bas + haut) / 2, cx, haut], A.fond, .62 * k); p.trait([bx, bas, (bx + cx) / 2 - .06, (bas + haut) / 2, cx, haut], A.peau, .48 * k);
    p.oeuf(cx, haut + .1, .46 * k, .5 * k, A.peau, A.fond);
    for (const y of [-.12, .08, .28]) p.trait([cx - .22, haut + y, cx + .3 * k, haut + y + .06], A.clair + "90", .05); // côtes
    if (A.pustules) for (const [a, b, c] of [[-.3, -.2, .17], [.1, -.3, .19], [-.15, .2, .2], [.25, .25, .15]]) { p.oeuf(cx + a, haut + .15 + b, c, c, "#b9c44a", A.fond, 0, .05); p.oeuf(cx + a - .05, haut + .1 + b, c * .4, c * .4, "#eef3a6"); }
    for (let i = 0; i < A.tubes; i++) for (const e of [.12, 0]) { const X = cx - .22 - i * .28 - e, Y = haut - .12 + i * (q ? .02 : .34); p.trait([X, Y, X - .5, Y - .42], A.fond, .2); p.trait([X, Y, X - .5, Y - .42], A.peau, .12); p.oeuf(X - .5, Y - .42, .08, .08, A.fond, A.clair, 0, .05); }
    jambe(pas, A);
    if (A.gorge) p.oeuf(cx + .35, haut - .25, .2, .24, A.gorge + "c0");
    p.trait([cx + .1, haut - .2, cx + .3, haut - .55], A.peau, .28);
    profilTete(p, A, cx + .35, haut - (q ? .4 : .8));
    bras(-pas, A);
  },
  reine(p, A, t) { DEBOUT.xeno(p, A, t); membre(p, A, .45, -2.7, .8, -2.45, 1.15, -2.65, true, .09); },
  humain(p, A, t) {
    const pas = Math.sin(t * .28) * .32, sol = A.tronc ? 1.75 : 0, k = A.k, T = A.tenue, y = v => v + sol; // tronc : posé au sol
    if (!A.tronc) for (const s of [-1, 1]) { const d = pas * s, c = s < 0 ? A.fond : A.bas ?? T; p.trait([-.02, -1.95, .1 + d * .6, -1, d, -.1], A.fond, .42); p.trait([-.02, -1.95, .1 + d * .6, -1, d, -.1], c, .3); p.trait([d - .05, -.05, d + .25, -.04], A.fond, .2); }
    else { p.oeuf(-.05, -.05, .75, .2, "#e9ecea90"); for (const X of [-.35, 0, .3]) p.trait([X * .6, y(-1.9), X * 1.6, -.02], "#eef1ef", .08); }
    if (A.cape) p.forme([.2, y(-3.35), -.5, y(-3.3), -.75, y(-1.2), .3, y(-1.2)], T, A.fond);
    p.trait([.12, y(-2.95), .3, y(-2.4)], A.fond, .3);
    p.forme([-.38 * k, y(-3.15), .38 * k, y(-3.15), .32 * k, y(-1.85), -.3 * k, y(-1.85)], T, A.fond, .1);
    if (A.cotes) for (const v of [-2.95, -2.7, -2.45, -2.2]) p.trait([-.28 * k, y(v), .32 * k, y(v + .06)], A.clair, .06); // combinaison nervurée
    else { p.forme([-.3 * k, y(-3.05), .3 * k, y(-3.05), .26 * k, y(-2.45), -.24 * k, y(-2.45)], A.clair + "50"); p.trait([-.3 * k, y(-1.95), .32 * k, y(-1.95)], A.fond, .12); }
    const X = A.arme ? .72 : .3, Y = A.arme ? -2.45 : -1.75;
    if (A.arme) { const L = A.lourd ? 1.75 : 1.5; p.trait([.1, y(-2.45), L, y(-2.6)], "#0c0f11", A.lourd ? .3 : .2); p.trait([.3, y(-2.5), L - .1, y(-2.63)], "#5a6266", .06); }
    p.trait([-.05, y(-3), .08, y(-2.4), X, y(Y)], A.fond, .32); p.trait([-.05, y(-3), .08, y(-2.4), X, y(Y)], T, .22); p.oeuf(X, y(Y), .11, .11, A.peau);
    if (A.pioche) { p.trait([.05, y(-1.35), 1, y(-2.35)], "#7a5a3a", .11); p.trait([.72, y(-2.65), 1.02, y(-2.38), 1.12, y(-1.95)], "#b9bcb8", .13); }
    p.trait([.03, y(-3.2), .06, y(-3.4)], A.peau, .2);
    p.oeuf(.08, y(-3.62), .27, .32, A.peau, A.fond); p.trait([.24, y(-3.66), .3, y(-3.66)], A.fond, .07);
    const c = A.casque ?? (A.chauve ? null : A.cheveux ?? "#2a211b");
    if (c) { p.forme([.34, y(-3.72), .24, y(-3.98), -.05, y(-4), -.26, y(-3.8), -.24, y(-3.45), -.08, y(-3.55), .02, y(-3.74)], c, A.fond, .06); if (A.casque) p.trait([.36, y(-3.72), -.1, y(-3.74)], A.clair, .07); }
    else p.oeuf(0, y(-3.8), .12, .07, "#ffffff80");
  }
};

// contexte redressé ; `cote` = −1 quand la cible est à gauche. Renvoie false si l'espèce reste vue de dessus (larves, facehuggers).
export function dessinerAnatomieDebout(ctx, id, r, tick, cote = 1) {
  const A = Object.hasOwn(ANATOMIES, id) ? ANATOMIES[id] : null;
  if (!A || !DEBOUT[A.corps]) return false;
  const g = r * 1.25 * (A.haut ?? 1); // même gabarit que les sprites de trois quarts
  if (!pose(ctx, id + (cote < 0 ? "|g" : "|d"), g, tick, 3.6, 5.2, .6, (c, u, t) => DEBOUT[A.corps](plume(c, u, cote), A, t))) DEBOUT[A.corps](plume(ctx, g, cote), A, tick);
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
  ctx.fillStyle = "#ffffff30"; for (const [a, l, e, y] of pieces) { ctx.beginPath(); ctx.rect(depart + a, y - e / 2, l, e * .28); ctx.fill(); } // filet de lumière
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
