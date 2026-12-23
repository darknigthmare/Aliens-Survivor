// v1.80 — Héros debout dans la vue de trois quarts, tracés par code (dessin seul, aucune règle de jeu).
// Le corps (profil, face, dos) est mis en cache par pose ; les bras et l'arme suivent la visée à chaque image.
// Un corps peint avec son arme de départ (hero-art-v168.mjs) passe toujours avant ce dessin.
// Tenues relevées sur les sprites vus de dessus du jeu ; tracés originaux, aucun photogramme copié (bible 217).
import {contextProjection, groundScale} from "./mission-projection.mjs";
import {DEBOUT, PROFILS_ARMES, bagues, boite, canon, chargeur, crosseFil, fente, frein, imageArme, lanceFlammes, lueur, mele, pistolet, plume, poignee, poly, pose, rail, tige, tube, verre} from "./silhouettes-v176.mjs";

const NOIR = "#05080a", BLANC = "#f2f7f8", N = "#1d2225", A = "#4b5459", G = "#838d91", K = "#5d6650", R = "#a3372c", J = "#d8a52c";
const TAU = Math.PI * 2;

// Dotation de base : ces armes ont un sprite vu de dessus, mais aucun profil avant la v1.80.
export const ARMES_BASE_DEBOUT = Object.freeze({
  weapon_m41a: [...crosseFil(4.4), ...poignee(4.6, 1.6), ...chargeur(8.4, 1.4, 3.2, 1.9, .3, N), poly("#4f5a3c", 3.6, -2.3, 14.4, -2.3, 15.6, -1.2, 15.6, 1.5, 3.6, 1.5), bagues(11, 15, -1, .9, 6), tube(N, 11.6, 16.8, 1.6, .95), bagues(12, 16, 1.6, .95, 5), canon(15.4, 19, -.7, .5), ...frein(19.8, -.7, .75), poly(R, 6.8, -.7, 8.6, -.7, 8.6, .3, 6.8, .3), poly("#4f5a3c", 4.6, -2.2, 5.4, -3.2, 10, -3.2, 11, -2.2), fente(9.2, -.9, 1.4)], // capot, lance-grenades dessous, compteur
  weapon_m56: [tige(A, .8, 5, 2.4, 2.4, 4.6, .6, 5.6), ...poignee(3, 1.8), boite(N, 1, 9.4, 2.1, 2.1), poly(K, 4.6, 1.8, 8.4, 1.8, 8.4, 5, 5, 5), tube(A, 9, 22, -.6, .85), tube(N, 9.4, 15, -.6, 1.3), bagues(9.6, 14.8, -.6, 1.3, 7), tube(N, 21, 24.6, -.6, 1.25), poly(N, 4, -2.2, 4.4, -3.8, 8, -3.8, 8.4, -2.2), verre("#7fe0a0", 7.9, -3, .55), poly(N, 14.6, 0, 15.8, 0, 15.4, 3.2, 14.4, 3.2)], // bras stabilisé, viseur, bac à munitions
  weapon_m240: lanceFlammes("#596052", A, 20, [...crosseFil(3.6)]),
  weapon_pistol: pistolet("#3b4245", 9),
  weapon_grenades: [["o", "#5a6b45", 3, 0, 1.9], bagues(1.8, 4.2, 0, 1.8, 3), tube(N, 4.4, 5.8, 0, .8), tige(G, .4, 5.6, -.6, 3.4, -2.4, 1.6, -1.8)],
  weapon_flare: [lueur("#ff5a4a", 9, 0, 3.6), tube(R, 0, 7.4, 0, .85), tube(N, 0, 1.4, 0, 1), poly("#ffd9b0", 7.2, -.8, 10, 0, 7.2, .8)],
  weapon_sentry: [tube(N, 6, 12.6, -1.6, .8), bagues(8, 12, -1.6, .8, 4), boite(K, .6, 8.4, 2.4, 2.8), tige(N, .6, 3, -2.7, 3.4, -4, 5.8, -4, 6.2, -2.7), poly(J, 1.4, 1.2, 7.6, 1.2, 7.6, 1.8, 1.4, 1.8), verre("#ff6a4a", 7, -.6, .5)], // tourelle repliée, portée à la main
  weapon_motion_tracker: [lueur("#6fe0a0", 4, -.6, 3), ...poignee(3, 1.9), boite(K, .8, 8, 2.4, 2.4), poly("#0f2a1e", 1.8, -2, 6.6, -2, 6.6, 1, 1.8, 1), tige("#6fe0a0", .35, 2.4, .6, 3.4, -.8, 5, -.8, 6, .6), verre("#c9ffe0", 4.6, -1.2, .35), tube(N, 7.8, 10.6, -.2, 1.5, 1), tube(A, 10.4, 11.4, -.2, .7)],
  weapon_mines: [tube(K, 1, 7, 0, 1.8), tube(N, .6, 1.8, 0, 2.2), bagues(2.4, 6.4, 0, 1.8, 4), verre("#ff5a4a", 6.8, 0, .7), tige(G, .35, 3, -1.8, 4, -3, 5, -1.8)],
  weapon_apc_support: [...poignee(3, 1.6), boite("#5f6a5a", .6, 7, 2, 1.8), tube(N, 6.6, 9.6, -1.2, 1), tube(N, 6.6, 9.6, .9, 1), verre("#ff7a5a", 9.5, -1.2, .75), verre("#8fc7e4", 9.5, .9, .75), tige(N, .4, 1.4, -2, 1, -5.4)], // désignateur, antenne
  weapon_em_pulse: [lueur("#7fc8ff", 5, 0, 3.4), tube(A, 1, 9, 0, 1.6), tube("#7fc8ff", 3.6, 4.4, 0, 1.8), tube("#7fc8ff", 6, 6.8, 0, 1.8), tube(N, .4, 1.8, 0, 1.9), tube(N, 8.4, 9.8, 0, 1.9)],
  weapon_acid_neutralizer: [...poignee(4, 1.4), tube("#d9e0da", .6, 7, 1.6, 1.7), poly("#5fae7a", 2, .2, 4.6, .2, 4.6, 3, 2, 3), tube(N, 4, 9, -1, .8), tube(G, 8.6, 12.4, -1, .45), tube(N, 12, 13.4, -1, .5, 1)],
  weapon_f44aa: [...crosseFil(4.2), ...poignee(4.6, 1.6), ...chargeur(8.6, 1.5, 3.6, 2, .3, N), poly("#cfc9b8", 3.6, -2, 13.8, -2, 15.4, -1, 15.4, 1.2, 12, 1.7, 3.6, 1.7), poly(N, 11.4, .6, 16.4, .6, 16.4, 2.2, 11.8, 2.2), canon(15.2, 19, -.4), ...frein(20, -.4, .9), ...rail(5, 13, -1.9), fente(6.4, -.9, 2.6), verre("#ff6a4a", 13.4, -.5, .45)] // carénage clair
});
const TIR_TICKS = 4, COUP_TICKS = 12, GRAND = 13.6, UNITE = 1.15; // px par rayon de corps (entre les humains adverses et les héros peints), px par unité d'arme
const POING = new Set(["weapon_pistol", "weapon_backup_pistol", "weapon_auriga_pistol", "weapon_seegson_revolver", "weapon_88mod4", "weapon_m4a3", "weapon_kramer_magnum", "weapon_hand_welder", "weapon_ion_torch", "weapon_christie_sleeve_guns"]);
const MELEE = new Set(["weapon_combat_knife", "weapon_cattle_prod", "weapon_fiorina_torch", "weapon_fiorina_axe", "weapon_maintenance_jack"]);
const OUTIL = new Set(["weapon_grenades", "weapon_flare", "weapon_sentry", "weapon_motion_tracker", "weapon_mines", "weapon_apc_support", "weapon_em_pulse", "weapon_molotov", "weapon_pipe_bomb", "weapon_acid_neutralizer", "weapon_fiorina_lead"]);
export const tenueArme = id => POING.has(id) ? "poing" : MELEE.has(id) ? "melee" : OUTIL.has(id) ? "outil" : "epaule";
// prise = abscisse de la main droite sur l'arme ; main = place de cette main, en rayons de corps.
const PRISE = {epaule: {prise: 5.2, main: [.36, -2.52]}, poing: {prise: 2.4, main: [.92, -2.78]}, melee: {prise: 2.4, main: [.56, -2.2]}, outil: {prise: 3.6, main: [.66, -2.35]}};

const marine = def => Object.freeze({tenue: "#5b5f43", bas: "#565a42", clair: "#7c7a52", casque: "#5a5c40", peau: "#c69a78", camo: true, sac: "#4c5038", lampe: true, k: 1, ...def});
const civil = def => Object.freeze({tenue: "#4a4f52", clair: "#8f999f", peau: "#c69a78", cheveux: "#3a2a20", k: 1, ...def});
const FEMME = {k: .88, haut: .96};
export const HEROS_DEBOUT = Object.freeze({
  marine: marine({}),
  jenette_vasquez: marine({...FEMME, casque: null, cheveux: "#1d1512", bandeau: "#b32a2a", peau: "#b98560", brasNus: true, sac: null, harnais: true, lampe: false}),
  mark_drake: marine({casque: null, cheveux: "#9a7c52", ras: true, peau: "#d0a684", brasNus: true, sac: null, harnais: true, lampe: false, k: 1.08}),
  dwayne_hicks: marine({casque: null, cheveux: "#7a5a38", dur: true}),
  ellen_ripley: civil({...FEMME, tenue: "#8d8f90", bas: "#4b4f5a", cheveux: "#33241c", boucles: true, brasNus: true, sac: "#5a5f66", bretelles: "#3a3f35"}),
  william_hudson: marine({cheveux: "#6b4a30"}),
  rain_carradine: civil({...FEMME, tenue: "#3d423a", bas: "#38424a", cheveux: "#2b1f1a", longs: true, brasNus: true}),
  sergeant_apone: marine({peau: "#6e4a36", k: 1.06, cigare: true}),
  robert_frost: marine({peau: "#6b4835", grenades: true}),
  cpl_dietrich: marine({...FEMME, cheveux: "#2b1d17", croix: true}),
  lieutenant_gorman: marine({casque: null, cheveux: "#5a4030", tenue: "#5d6848", camo: false, sac: null, dur: true}),
  cpl_ferro: marine({...FEMME, tenue: "#565c3e", camo: false, casque: "#4a4d3a", visiere: "#1b2226", sac: null, lampe: false}),
  bishop: civil({tenue: "#2c3252", bas: "#2a3050", clair: "#59628c", cheveux: "#5a4433"}),
  annalee_call: civil({...FEMME, tenue: "#3a3f4d", manches: "#6d7284", bas: "#6a6f80", cheveux: "#1c1615", court: true}),
  walter: civil({tenue: "#2f2c2d", bas: "#2b292a", clair: "#6a6462", cheveux: "#33251e", capuche: "#262425"}),
  class_scout: marine({casque: "#6a6647", tenue: "#615d42", sac: "#575238"}),
  class_tech: marine({casque: "#57583f", outils: true}),
  carter_burke: civil({tenue: "#a88f63", manches: "#7d8494", bas: "#6d7382", cheveux: "#38271d", col: true}),
  spunkmeyer: marine({casque: null, casquette: "#4d5238", camo: false, tenue: "#565b3e", cheveux: "#4a3426", sac: null, lampe: false}),
  wierzbowski: marine({k: 1.05, clair: "#8a8458"}),
  crowe: marine({casque: "#66603f", peau: "#cfa283"}),
  arch_apc_driver: marine({casque: "#5f6440", camo: false, visiere: "#20272b", sac: null, lampe: false}),
  arch_ship_armorer: civil({tenue: "#4a3a30", manches: "#4a4f3a", bas: "#45493a", cheveux: "#3a251a", outils: true}),
  arch_synth_2122: civil({tenue: "#8f9ba4", bas: "#86929b", clair: "#c2ccd2", peau: "#d9c0a8", cheveux: "#4a382b"}),
  arch_synth_2093: civil({tenue: "#34435c", bas: "#303d54", clair: "#8c9aae", peau: "#e2c9b2", cheveux: "#c49b57"}),
  arch_synth_2142: civil({tenue: "#4c4845", bas: "#474340", clair: "#8b8580", peau: "#d8c2ae", chauve: true}),
  arch_inmate: civil({tenue: "#5e4a34", bas: "#4e3e2e", clair: "#8a7355", peau: "#c79a7c", chauve: true}),
  arch_tug_crew: civil({tenue: "#2f4a3c", manches: "#c9bd9a", bas: "#54586a", cheveux: "#1e1815", casquette: "#2c4538"}),
  arch_expedition_scientist: civil({tenue: "#2f4f7c", bas: "#2b4870", clair: "#a9b6bf", cheveux: "#4a3427", bulle: true, sac: "#8a949a"}),
  arch_scavenger: civil({tenue: "#4d4631", bas: "#454031", clair: "#8a7a52", cheveux: "#33261d", bretelles: "#6a5532", sac: "#5a4a30"}),
  arch_colonist: civil({tenue: "#5a4232", bas: "#3f3d3a", clair: "#8a8f92", cheveux: "#4a3022", sac: "#565c60", longs: true, ...FEMME}),
  arch_company_scientist: civil({tenue: "#cfcabb", bas: "#4b4f55", clair: "#f0ede2", cheveux: "#2a2220", blouse: true})
});

const TACHES = [[-.13, -2.82, 0], [.13, -2.52, 1], [-.08, -2.3, 0], [.1, -2.92, 1], [-.02, -2.6, 0], [.16, -2.2, 0], [-.16, -2.5, 1]];
function camouflage(p, large, tete) {
  for (const [x, y, c] of TACHES) p.oeuf(x * large, y, .1, .055, c ? "#a3976478" : "#26291c90", null, .4);
  if (tete) for (const [x, y, c] of [[-.14, -3.86, 0], [.05, -3.95, 1], [.16, -3.87, 0], [-.02, -3.84, 0]]) p.oeuf(x, y, .075, .04, c ? "#a3976478" : "#26291c90", null, .3);
}
// Profil : le corps humain partagé, sans bras ni arme, plus les signes de chacun.
function profil(p, H, t) {
  const c = {...H, corps: "humain", fond: NOIR, arme: false, heros: true};
  if (H.sac) { p.forme([-.26, -3.12, -.58, -3.02, -.62, -2.3, -.24, -2.16], H.sac, NOIR, .05); p.trait([-.54, -2.86, -.3, -2.92], mele(H.sac, BLANC, .25), .04); p.forme([-.6, -2.62, -.7, -2.58, -.7, -2.36, -.6, -2.32], mele(H.sac, NOIR, .2), NOIR, .03); }
  if (H.longs) p.forme([-.22, -3.88, -.34, -3.5, -.32, -3.06, -.1, -3.04, .02, -3.5], H.cheveux, mele(H.cheveux, NOIR, .6), .035);
  if (H.blouse) p.forme([-.3, -2.3, .3, -2.3, .34, -1.25, -.36, -1.2], H.tenue, NOIR, .05);
  DEBOUT.humain(p, c, t);
  if (H.camo) camouflage(p, H.k, H.casque);
  if (H.harnais) { p.trait([-.2, -3.08, .22, -2.2], "#23272a", .1); p.trait([.2, -3.08, -.24, -2.2], "#23272a", .1); p.forme([-.3, -2.2, .3, -2.2, .3, -1.96, -.3, -1.96], "#30363a", NOIR, .04); p.oeuf(.06, -2.62, .09, .09, "#6d757a", NOIR); }
  if (H.bretelles) p.trait([-.1, -3.1, .02, -2.7, -.08, -2], H.bretelles, .09);
  if (H.croix) { p.forme([-.02, -2.8, .2, -2.8, .2, -2.58, -.02, -2.58], "#e6e6df", NOIR, .02); p.trait([.09, -2.77, .09, -2.61], R, .05); p.trait([.01, -2.69, .17, -2.69], R, .05); }
  if (H.grenades) for (const x of [-.14, 0, .14]) p.oeuf(x, -2.48 - x * .8, .055, .075, "#6f7d52", NOIR);
  if (H.outils) { p.forme([-.16, -2.05, .16, -2.05, .16, -1.76, -.16, -1.76], "#4a3b2a", NOIR, .035); p.trait([-.08, -2.12, -.08, -1.92], J, .05); p.trait([.03, -2.14, .03, -1.92], "#aab4b8", .05); }
  if (H.col) { p.trait([.02, -3.12, .2, -3], "#e4e4de", .07); p.trait([.21, -3, .24, -2.5], "#7a2e2c", .06); }
  if (H.lampe) { p.oeuf(-.14, -3.2, .08, .06, "#30363a", NOIR); p.oeuf(-.06, -3.2, .035, .04, "#fff3c8"); }
  tete(p, H, 1);
}
function tete(p, H, cote) { // couvre-chefs et cheveux du profil
  const c = H.cheveux;
  if (H.boucles) for (const [x, y, r] of [[-.2, -3.5, .12], [-.25, -3.68, .13], [-.2, -3.86, .13], [-.04, -3.97, .13], [.12, -3.94, .11], [-.12, -3.4, .1], [-.08, -3.74, .12]]) p.oeuf(x, y, r, r, c, mele(c, NOIR, .6));
  if (H.bandeau) { p.trait([-.24, -3.74, 0, -3.8, .26, -3.8], H.bandeau, .11); p.trait([-.24, -3.74, -.36, -3.6, -.34, -3.48], H.bandeau, .06); }
  if (H.casquette) { p.forme([-.25, -3.76, -.22, -3.98, 0, -4.05, .22, -3.98, .27, -3.8], H.casquette, NOIR, .04); p.trait([.2, -3.8, .44, -3.76], mele(H.casquette, NOIR, .3), .07); }
  if (H.capuche) p.forme([.04, -3.98, -.2, -3.98, -.33, -3.7, -.3, -3.2, -.1, -3.12, -.14, -3.5, -.08, -3.8], H.capuche, NOIR, .04);
  if (H.visiere) p.forme([.1, -3.84, .36, -3.8, .35, -3.68, .14, -3.68], H.visiere, NOIR, .03);
  if (H.cigare) { p.trait([.27, -3.46, .44, -3.44], "#5d3b22", .06); p.oeuf(.45, -3.44, .03, .03, "#ff9a4a"); }
  if (H.bulle) { p.oeuf(.05, -3.66, .43, .47, "#c4e6f238"); p.trait([-.24, -3.9, -.06, -4.06, .16, -4.07], "#f2fbffb0", .045); p.forme([-.34, -3.3, .4, -3.3, .34, -3.12, -.3, -3.12], "#a9b6bf", NOIR, .04); }
}
// Face et dos : quand la visée va vers la caméra ou s'en éloigne.
function frontal(p, H, t, dos) {
  const pas = H.pas === undefined ? Math.sin(t * .28) : 0, B = H.bas ?? H.tenue, T = H.tenue, k = H.k, CUIR = "#24282b", dur = !!H.casque || H.dur, P = H.peau;
  if (H.longs && !dos) p.forme([-.26, -3.85, -.32, -3.1, .32, -3.1, .26, -3.85], H.cheveux, mele(H.cheveux, NOIR, .6), .035);
  if (H.sac && !dos) for (const s of [-1, 1]) p.forme([s * .3 * k, -3, s * .48 * k, -2.9, s * .46 * k, -2.3, s * .3 * k, -2.2], H.sac, NOIR, .04);
  for (const s of [-1, 1]) {
    const l = Math.max(0, pas * s) * .3; // pied levé
    p.fuseau([s * .15 * k, -1.92, s * .19, -1.45, s * .2, -1 - l * .5, s * .2, -.6 - l, s * .2, -.22 - l], [.2 * k, .19, .145, .15, .11], l ? mele(B, NOIR, .15) : B);
    p.trait([s * .12, -1.42, s * .3, -1.48], mele(B, NOIR, .4), .035);
    if (dur && !dos) p.oeuf(s * .2, -1.04 - l * .5, .1, .14, mele(T, H.clair, .35), NOIR);
    p.fuseau([s * .2, -.38 - l, s * .21, -.1 - l], [.12, .12], CUIR); p.oeuf(s * .22, -.05 - l, .13, dos ? .07 : .1, CUIR, NOIR);
  }
  if (H.blouse) p.forme([-.36, -2.3, .36, -2.3, .42, -1.2, -.42, -1.2], T, NOIR, .05);
  p.fuseau([0, -3.05, 0, -3.42], [.15, .12], mele(P, NOIR, .25), NOIR);
  p.fuseau([0, -1.98, 0, -2.3, 0, -2.62, 0, -2.84], [.32 * k, .3 * k, .4 * k, .38 * k], T, NOIR);
  if (H.camo) { camouflage(p, 1.9 * k, false); }
  if (dur) { const g = mele(T, H.clair, .3); p.forme([-.3 * k, -3.08, .3 * k, -3.08, .38 * k, -2.62, .26 * k, -2.3, -.26 * k, -2.3, -.38 * k, -2.62], g, NOIR, .04); p.trait([-.26 * k, -3.03, .26 * k, -3.03], mele(g, BLANC, .4), .035); p.trait([0, -3, 0, -2.35], mele(g, NOIR, .4), .035); if (H.camo) camouflage(p, 1.5 * k, false); }
  else if (!dos) { p.trait([0, -3.05, 0, -2.05], mele(T, NOIR, .4), .035); p.trait([-.18, -3.14, 0, -2.84, .18, -3.14], mele(T, BLANC, .25), .05); }
  if (H.harnais) { p.trait([-.3, -3.06, .28, -2.15], "#23272a", .1); p.trait([.3, -3.06, -.28, -2.15], "#23272a", .1); }
  if (H.bretelles) for (const s of [-1, 1]) p.trait([s * .22, -3.1, s * .2, -2.05], H.bretelles, .08);
  if (H.col && !dos) { p.trait([-.12, -3.12, 0, -2.98, .12, -3.12], "#e4e4de", .06); p.trait([0, -2.98, 0, -2.5], "#7a2e2c", .07); }
  if (H.croix && !dos) { p.oeuf(.18, -2.76, .09, .09, "#e6e6df"); p.trait([.18, -2.82, .18, -2.7], R, .04); p.trait([.12, -2.76, .24, -2.76], R, .04); }
  if (H.grenades && !dos) for (const x of [-.22, -.07, .08, .23]) p.oeuf(x, -2.56 - x * .5, .055, .075, "#6f7d52", NOIR);
  if (H.sac && dos) { p.forme([-.34 * k, -3.04, .34 * k, -3.04, .36 * k, -2.2, -.36 * k, -2.2], H.sac, NOIR, .05); p.trait([-.26 * k, -2.86, .26 * k, -2.86], mele(H.sac, BLANC, .25), .05); p.forme([-.2, -2.6, .2, -2.6, .2, -2.3, -.2, -2.3], mele(H.sac, NOIR, .22), NOIR, .03); }
  p.trait([-.3 * k, -1.98, .3 * k, -1.98], CUIR, .13); if (!dos) p.oeuf(0, -1.98, .06, .055, "#a9a07c");
  if (dur || H.outils) for (const s of [-1, 1]) p.forme([s * .14, -2.02, s * .3, -2.02, s * .3, -1.78, s * .14, -1.78], mele(CUIR, T, .45), NOIR, .03);
  // Tête
  const c = H.cheveux ?? "#2a211b", F = mele(P, NOIR, .35);
  for (const s of [-1, 1]) p.oeuf(s * .245, -3.64, .04, .07, P, F);
  p.oeuf(0, -3.65, .235, .31, P, NOIR);
  if (!dos) {
    for (const s of [-1, 1]) { p.oeuf(s * .095, -3.68, .055, .035, F); p.oeuf(s * .095, -3.68, .036, .022, "#eef1ee"); p.oeuf(s * .095, -3.68, .018, .022, "#20262a"); p.trait([s * .05, -3.755, s * .15, -3.75], mele(c, NOIR, .2), .03); }
    p.trait([.005, -3.66, .02, -3.57, -.02, -3.56], F, .025); p.trait([-.06, -3.475, .06, -3.475], mele(P, "#6a2a26", .5), .03);
    if (H.cigare) p.trait([.06, -3.47, .14, -3.42], "#5d3b22", .06);
  } else if (!H.chauve) p.oeuf(0, -3.67, .25, .3, c, mele(c, NOIR, .6));
  if (H.longs && dos) p.forme([-.25, -3.75, .25, -3.75, .28, -3.05, 0, -2.98, -.28, -3.05], c, mele(c, NOIR, .6), .035);
  if (H.casque) { p.forme([-.3, -3.7, -.28, -3.92, -.14, -4.06, .14, -4.06, .28, -3.92, .3, -3.7, .2, -3.79, -.2, -3.79], H.casque, NOIR, .045); if (dos) p.forme([-.29, -3.8, .29, -3.8, .25, -3.46, -.25, -3.46], H.casque, NOIR, .04); p.trait([-.13, -4, .13, -4], mele(H.casque, BLANC, .4), .05); if (H.camo) for (const [x, y] of [[-.15, -3.88], [.06, -3.95], [.17, -3.86]]) p.oeuf(x, y, .07, .04, "#26291c90"); }
  else if (!H.chauve && !dos) p.forme([-.26, -3.6, -.25, -3.88, -.12, -4, .12, -4, .25, -3.88, .26, -3.6, .19, -3.8, .02, -3.83, -.17, -3.79], c, mele(c, NOIR, .6), .035);
  if (H.boucles) for (const [x, y] of [[-.24, -3.5], [.24, -3.5], [-.27, -3.7], [.27, -3.7], [-.18, -3.9], [.18, -3.9], [0, -3.97]]) p.oeuf(x, y, .11, .11, c, mele(c, NOIR, .6));
  if (H.bandeau) p.trait([-.24, -3.81, .24, -3.81], H.bandeau, .11);
  if (H.casquette) { p.forme([-.26, -3.78, -.22, -3.98, 0, -4.05, .22, -3.98, .26, -3.78], H.casquette, NOIR, .04); if (!dos) p.trait([-.2, -3.78, .2, -3.78], mele(H.casquette, NOIR, .35), .08); }
  if (H.capuche) { if (dos) { p.forme([-.26, -3.2, -.3, -3.72, -.16, -4.02, .16, -4.02, .3, -3.72, .26, -3.2], H.capuche, NOIR, .045); p.trait([0, -3.98, .01, -3.3], mele(H.capuche, NOIR, .4), .035); } else p.trait([-.27, -3.2, -.31, -3.7, -.14, -4.02, .14, -4.02, .31, -3.7, .27, -3.2], H.capuche, .12); }
  if (H.visiere && !dos) p.forme([-.22, -3.79, .22, -3.79, .19, -3.65, -.19, -3.65], H.visiere, NOIR, .03);
  if (H.bulle) { p.oeuf(0, -3.66, .42, .46, "#c4e6f238"); p.trait([-.26, -3.86, -.12, -4.03, .06, -4.07], "#f2fbffb0", .045); p.forme([-.36, -3.3, .36, -3.3, .32, -3.12, -.32, -3.12], "#a9b6bf", NOIR, .04); }
  if (H.lampe && !dos) { p.oeuf(-.34, -3.16, .08, .07, "#30363a", NOIR); p.oeuf(-.34, -3.14, .04, .035, "#fff3c8"); }
}

const fini = (v, d) => Number.isFinite(v) ? v : d;
// Géométrie commune au dessin et à la flamme de bouche. Renvoie null hors trois quarts ou pour un héros inconnu.
function geometrie(ctx, run) {
  const p = run?.p, id = run?.crewId ?? "marine", sol = groundScale(contextProjection(ctx));
  if (sol === 1 || !p || !run.weaponId || !Object.hasOwn(HEROS_DEBOUT, id)) return null;
  const pieces = PROFILS_ARMES[run.weaponId] ?? ARMES_BASE_DEBOUT[run.weaponId];
  if (!pieces) return null;
  const H = HEROS_DEBOUT[id], cap = fini(p.marineHeading, fini(p.angle, 0)), x = Math.cos(cap), y = Math.sin(cap) * sol;
  const vue = Math.abs(x) >= .5 ? "profil" : y > 0 ? "face" : "dos", cote = x < 0 ? -1 : 1, g = GRAND * (H.haut ?? 1);
  const mode = tenueArme(run.weaponId), {prise, main} = PRISE[mode], age = p.marineLastShot >= 0 ? run.tick - p.marineLastShot : Infinity;
  const raccourci = vue === "profil" ? 1 : Math.max(.72, Math.hypot(x, y)); // l'arme pointe vers la caméra ou s'en éloigne
  let angle = Math.atan2(y, vue === "profil" ? Math.abs(x) : x * cote); // dans le repère du côté regardé
  if (mode === "melee") angle += age >= 0 && age < COUP_TICKS ? -1.3 + 2.1 * age / COUP_TICKS : -.7;
  if (mode === "outil") angle *= .35;
  const recul = mode !== "melee" && age >= 0 && age < TIR_TICKS ? [1.6, 1.1, .6, .25][age] / g : 0;
  const c = Math.cos(angle), s = Math.sin(angle), pivot = vue === "profil" ? [-.02, -2.9] : [vue === "dos" ? .16 : -.06, -2.75];
  const dx = main[0] * (vue === "profil" ? 1 : .35), dy = main[1] + 2.9;
  const M = [pivot[0] + dx * c - (mode === "epaule" ? 0 : dy * s) - c * recul, pivot[1] + dx * s + dy * (vue === "profil" ? 1 : .8) - s * recul]; // main droite
  const u = UNITE / g * raccourci, sur = d => [M[0] + c * (d - prise) * u, M[1] + s * (d - prise) * u];
  return {H, id, vue, cote, g, sol, mode, angle, raccourci, prise, M, sur, long: longueur(run.weaponId, pieces)};
}
const longueurs = new Map();
function longueur(id, pieces) { // bout du canon, en unités d'arme
  if (!longueurs.has(id)) longueurs.set(id, Math.max(...pieces.map(([t, c, ...q]) => t === "p" ? Math.max(...q[0].filter((_, i) => !(i % 2))) : t === "t" ? q[1] : 0)));
  return longueurs.get(id);
}
export const herosDebout = (ctx, run) => !!geometrie(ctx, run);

function manche(p, H, epaule, coude, main, ombre) {
  const f = c => ombre ? mele(c, NOIR, .4) : c, T = f(H.manches ?? H.tenue), P = f(H.peau), nu = H.brasNus;
  p.fuseau([...epaule, (epaule[0] + coude[0]) / 2, (epaule[1] + coude[1]) / 2 - .01, ...coude], [.15 * H.k, .13, .105], nu ? P : T);
  p.fuseau([...coude, (coude[0] + main[0]) / 2, (coude[1] + main[1]) / 2 + .02, ...main], [.105, .1, .07], nu ? P : T);
  if (!nu) p.trait([coude[0] - .08, coude[1] - .06, coude[0] + .07, coude[1] - .02], mele(T, NOIR, .4), .035);
  p.oeuf(main[0], main[1], .09, .085, P, NOIR);
}
const coude = (e, m, ecart) => [(e[0] + m[0]) / 2 + ecart[0], (e[1] + m[1]) / 2 + ecart[1]];

// Dessine le héros et son arme, pieds en (p.x, p.y). Renvoie false si la vue ou le héros n'est pas concerné.
export function dessinerHerosDebout(ctx, run) {
  const v = geometrie(ctx, run);
  if (!v) return false;
  const {H, id, vue, cote, g, sol, mode, angle, raccourci, prise, M, sur, long} = v, q = run.p;
  const marche = q.marineLastStep === run.tick, recule = Math.cos(fini(q.marineTravelHeading, 0) - fini(q.marineHeading, 0)) < -.3;
  const t = (recule ? -1 : 1) * fini(q.marineStride, 0) / 40 * TAU / .28;
  ctx.save(); ctx.translate(q.x, q.y);
  ctx.beginPath(); ctx.ellipse(0, 0, g * .8, g * .5, 0, 0, TAU); ctx.fillStyle = "#00000059"; ctx.fill(); // ombre au sol
  ctx.scale(1, 1 / sol);
  const p = plume(ctx, g, cote, 1);
  const arme = () => {
    ctx.save(); ctx.translate(M[0] * g * cote, M[1] * g); ctx.scale(cote, 1); ctx.rotate(angle); ctx.scale(UNITE * raccourci, UNITE); ctx.translate(-prise, mode === "epaule" || mode === "poing" ? -1.6 : 0);
    imageArme(ctx, run.weaponId, PROFILS_ARMES[run.weaponId] ?? ARMES_BASE_DEBOUT[run.weaponId]); ctx.restore();
  };
  const seconde = mode === "epaule" ? sur(Math.min(13, long * .66)) : mode === "poing" ? sur(prise + .6) : mode === "outil" ? sur(prise + 2.6) : [.26, -1.85];
  const corps = () => {
    const h = marche ? H : {...H, pas: .13}, tracer = (c, u, tt) => { const pl = plume(c, u, cote, 1); if (vue === "profil") profil(pl, h, tt); else frontal(pl, h, tt, vue === "dos"); };
    if (!pose(ctx, "heros|" + id + "|" + vue + cote + (marche ? "" : "|repos"), g, marche ? t : 0, 1.6, 4.4, .4, tracer)) tracer(ctx, g, marche ? t : 0);
  };
  if (vue === "profil") {
    corps();
    const loin = [.14, -2.92], pres = [-.05, -2.94];
    manche(p, H, loin, coude(loin, seconde, [.02, .24]), seconde, true);
    arme();
    manche(p, H, pres, coude(pres, M, [-.1, .2]), M, false);
    if (H.casque || H.dur) { p.oeuf(-.09, -2.98, .17 * H.k, .15, mele(H.tenue, H.clair, .35), NOIR); if (H.camo) p.oeuf(-.1, -3, .07, .04, "#26291c90"); }
  } else {
    const e = .42 * H.k, D = [-e, -2.86], W = [e, -2.86], bras = () => { manche(p, H, W, coude(W, seconde, [.12, .18]), seconde, false); manche(p, H, D, coude(D, M, [-.12, .2]), M, false); };
    if (vue === "dos") { arme(); bras(); corps(); } else { corps(); arme(); bras(); }
    for (const s of [-1, 1]) p.oeuf(s * e, -2.92, .16 * H.k, .15, H.casque || H.dur ? mele(H.tenue, H.clair, .35) : H.brasNus ? H.peau : H.manches ?? H.tenue, NOIR);
  }
  ctx.restore();
  return true;
}
// Bouche du canon, en px d'écran depuis les pieds : la flamme part de l'arme, pas du sol.
export function boucheHerosDebout(ctx, run) {
  const v = geometrie(ctx, run);
  if (!v) return null;
  const [x, y] = v.sur(v.long), a = v.angle;
  return {x: x * v.g * v.cote, y: y * v.g, angle: v.cote < 0 ? Math.PI - a : a, hauteur: v.M[1] * v.g};
}
