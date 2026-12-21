// v1.70 — Textures de sol et de mur générées (création originale, lot data/art-v170.json).
// Elles remplacent le dessin procédural là où il n'y avait pas d'image : grammaires de quartier
// sans texture et secteurs de film du Nostromo (f79) et de Fiorina (f92). Une image non prête rend
// false : l'appelant garde son dessin procédural. Aucun tirage, aucun état de partie.
import {FILM_SECTORS} from "./film-sectors.mjs";
import {imagesPropsV170} from "./props-v170.mjs";

const TILE = 32, PERIODE = 128; // une texture couvre 4 × 4 cases, pour que ses motifs restent lisibles
const cache = new Map();
// Liste explicite (préchargement) : la version autonome du jeu (scripts/build_standalone.py) l'emballe en entier.
if (typeof Image !== "undefined") for (const nom of ["tex_derelict_mur", "tex_derelict_sol", "tex_fiorina_mur", "tex_fiorina_sol", "tex_nostromo_mur", "tex_nostromo_sol", "tex_quartier_mur", "tex_quartier_sol"]) { const im = new Image(); im.src = new URL(`../assets/environment/textures_v170/${nom}.png`, import.meta.url); cache.set(nom, im); }
if (typeof Image !== "undefined") for (const nom of ["tex_auriga_mur", "tex_hadley_mur", "tex_ruche_mur", "tex_ruche_sol", "tex_sev_mur", "tex_sev_sol_soins", "tex_sev_sol_transit", "tex_sev_sol_usine", "tex_tuyaux"]) { const im = new Image(); im.src = new URL(`../assets/environment/textures_v171/${nom}.png`, import.meta.url); cache.set(nom, im); } // v1.71 (data/art-v171.json), même cache
export const imageV170 = nom => cache.get(nom) ?? null;
const prete = im => im?.complete && im.naturalWidth > 0;

// Grammaires de quartiers-art-v144 : 0 bloc, 1 extérieur, 2 dédale, 3 ruche, 4 hall, 5 roche, 6 coque, 7 ingénieur.
// Coque et ingénieur ont déjà leurs textures (v1.45) ; la ruche a les siennes depuis v1.71.
export const TEXTURES_QUARTIER = Object.freeze({
  0: {sol: "tex_quartier_sol", mur: "tex_quartier_mur", voile: .22},
  1: {sol: "tex_derelict_sol", mur: "tex_derelict_sol", voile: .12},
  2: {sol: "tex_nostromo_sol", mur: "tex_quartier_mur", voile: .26},
  3: {sol: "tex_ruche_sol", mur: "tex_ruche_mur", voile: .1},
  4: {sol: "tex_quartier_sol", mur: "tex_quartier_mur", voile: .12},
  5: {sol: "tex_derelict_sol", mur: "tex_derelict_sol", voile: .18},
  6: {mur: "tex_derelict_mur"} // coque : sol v1.45 conservé ; mur de secours quand la vue n'a pas de façade v1.45
});
export const TEXTURES_FILM = Object.freeze({
  mission_survival_f79: {sol: "tex_nostromo_sol", mur: "tex_nostromo_mur", voile: .2, porte: "nostromo"},
  mission_survival_f92: {sol: "tex_fiorina_sol", mur: "tex_fiorina_mur", voile: .2, porte: "fiorina"}
});
// Plan en cases : une Survie de film (Nostromo, Fiorina) habille ses grammaires d'intérieur (bloc, dédale, hall)
// avec les textures de son lieu ; les autres grammaires gardent celles du tableau commun.
export const textureDeCase = (s, g) => (TEXTURES_FILM[s?.missionId] && (g === 0 || g === 2 || g === 4)) ? TEXTURES_FILM[s.missionId] : TEXTURES_QUARTIER[g];
// Style de porte d'une Survie : celui de son lieu, sinon la porte commune.
export const styleDePorte = s => s?.missionId === "mission_survival_derelict" ? "derelict" : TEXTURES_FILM[s?.missionId]?.porte ?? "quartier";
// filmSectorDef recopie la palette du secteur d'origine : elle sert de clé.
const parPalette = new Map(Object.entries(TEXTURES_FILM).map(([m, t]) => [FILM_SECTORS[m].palette, t]));
export const texturesDuFilm = def => parPalette.get(def?.palette) ?? null;

// Remplit la case (px, py) avec la portion de texture qui lui revient ; `bords` assombrit les côtés murés.
export function dessinerTexture(ctx, nom, px, py, voile = 0, bords = 0) {
  const im = imageV170(nom);
  if (!prete(im)) return false;
  const u = ((px % PERIODE) + PERIODE) % PERIODE, v = ((py % PERIODE) + PERIODE) % PERIODE, k = im.naturalWidth / PERIODE;
  ctx.drawImage(im, u * k, v * k, TILE * k, TILE * k, px, py, TILE, TILE);
  ctx.save();
  if (voile) { ctx.fillStyle = `rgba(5,8,11,${voile})`; ctx.fillRect(px, py, TILE, TILE); }
  if (bords) { // ombre de pied de mur, lisible sans plinthe procédurale
    ctx.fillStyle = "rgba(0,0,0,.35)";
    if (bords & 1) ctx.fillRect(px, py, TILE, 4);
    if (bords & 2) ctx.fillRect(px + TILE - 4, py, 4, TILE);
    if (bords & 4) ctx.fillRect(px, py + TILE - 4, TILE, 4);
    if (bords & 8) ctx.fillRect(px, py, 4, TILE);
  }
  ctx.restore();
  return true;
}
// Images à surveiller par le cache de terrain (il repeint quand elles finissent de charger).
export const imagesTexturesV170 = noms => [...new Set(noms)].map(imageV170).filter(Boolean);
// Plan en cases (s.quartiers) : textures de sol et de mur, et props peints dans le cache (mobilier, sas, socles).
export const imagesSolsV170 = s => !s?.quartiers ? [] : [
  ...imagesTexturesV170([...Object.values(TEXTURES_QUARTIER), ...Object.values(TEXTURES_FILM)].flatMap(t => [t.sol, t.mur]).filter(Boolean)),
  ...imagesPropsV170(["prop_terminal", "prop_casier", "prop_grille_sol", "ruche_flaque", "ruche_excroissance"])];
