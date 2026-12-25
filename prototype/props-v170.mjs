// v1.70 — Props et portes générés (création originale, lot data/art-v170.json). Dessin seul : aucun
// tirage, aucun état de partie. Une image non prête rend false et l'appelant garde son dessin procédural.
import {imageLOD} from "./lod-v172.mjs";
import {ombrePortee} from "./relief-v174.mjs";
import {ouverturePorte, dessinerBattants} from "./portes-v170.mjs";

const cache = new Map();
// Liste explicite (préchargement) : la version autonome du jeu (scripts/build_standalone.py) l'emballe en entier.
if (typeof Image !== "undefined") for (const nom of ["porte_derelict_battant", "porte_derelict_cadre", "porte_fiorina_battant", "porte_fiorina_cadre", "porte_nostromo_battant", "porte_nostromo_cadre", "porte_quartier_battant", "porte_quartier_cadre", "prop_bouche_acide", "prop_caisse_munitions", "prop_caisse_soin", "prop_casier", "prop_cuve", "prop_grille_sol", "prop_terminal"]) { const im = new Image(); im.src = new URL(`../assets/props/individual_v170/${nom}.png`, import.meta.url); cache.set(nom, im); }
if (typeof Image !== "undefined") for (const nom of ["ruche_excroissance", "ruche_flaque", "sev_banc", "sev_caisse", "sev_console", "sev_cuve", "sev_lit"]) { const im = new Image(); im.src = new URL(`../assets/props/individual_v171/${nom}.png`, import.meta.url); cache.set(nom, im); } // v1.71 (data/art-v171.json), même cache
export const propV170 = nom => cache.get(nom) ?? null;
const A_PLAT = new Set(["prop_grille_sol", "prop_bouche_acide", "ruche_flaque"]); // au ras du sol : pas d'ombre portée
const prete = im => im?.complete && im.naturalWidth > 0;

// Prop centré en (x, y), largeur affichée `largeur`, proportions de l'image gardées.
export function dessinerPropV170(ctx, nom, x, y, largeur) {
  const im = propV170(nom);
  if (!prete(im)) return false;
  const h = largeur * im.naturalHeight / im.naturalWidth;
  if (!A_PLAT.has(nom)) ombrePortee(ctx, im, x, y, largeur, h, Math.min(largeur, h) * .24, .6); // v1.74
  ctx.drawImage(imageLOD(ctx, im, largeur), x - largeur / 2, y - h / 2, largeur, h);
  return true;
}

// Portes : `ouverture` = part de la largeur du cadre entre ses montants (mesurée sur l'alpha, data/art-v170.json).
export const PORTES_V170 = Object.freeze({
  quartier: {cadre: "porte_quartier_cadre", battant: "porte_quartier_battant", ouverture: 0.684},
  nostromo: {cadre: "porte_nostromo_cadre", battant: "porte_nostromo_battant", ouverture: 0.68},
  fiorina: {cadre: "porte_fiorina_cadre", battant: "porte_fiorina_battant", ouverture: 0.645},
  derelict: {cadre: "porte_derelict_cadre", battant: "porte_derelict_battant", ouverture: 0.311}
});
// Porte posée sur l'axe x, centrée sur l'origine courante ; `longueur` = largeur du passage ; k ∈ [0,1].
export function dessinerPorteV170(ctx, style, longueur, k, epaisseurMax = 24) {
  const p = PORTES_V170[style], cadre = p && propV170(p.cadre), battant = p && propV170(p.battant);
  if (!prete(cadre) || !prete(battant)) return false;
  const l = longueur / p.ouverture, h = Math.min(epaisseurMax * 1.6, l * cadre.naturalHeight / cadre.naturalWidth);
  const lb = longueur * 1.04, hb = Math.min(epaisseurMax, lb * battant.naturalHeight / battant.naturalWidth);
  dessinerBattants(ctx, battant, lb, hb, k, longueur);
  ctx.drawImage(imageLOD(ctx, cadre, l), -l / 2, -h / 2, l, h);
  return true;
}
const portesAnim = new Map();
// Ouverture lissée d'une porte de terrain, par clé stable (position) ; horloge de la page.
export const ouvertureV170 = (cle, ouverte) => ouverturePorte(portesAnim, cle, ouverte, (globalThis.performance?.now?.() ?? 0) / 1000);
export const imagesPropsV170 = noms => noms.map(propV170).filter(Boolean);
