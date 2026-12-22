// v1.71 — Matières de campagne : sol et mur générés par monde et par thème de zone, variantes de props par
// monde (data/art-v170.json, data/art-v171.json). Dessin seul ; une image non prête rend null et l'appelant garde
// son rendu d'origine (plaque de pont générique, aplat de mur, prop d'expédition).
import {imageV170} from "./textures-v170.mjs";
import {propV170} from "./props-v170.mjs";

const SEV = "tex_sev_mur", NOS = {sol: "tex_nostromo_sol", mur: "tex_nostromo_mur"}, FIO = {sol: "tex_fiorina_sol", mur: "tex_fiorina_mur"};
// monde → thème de zone (3e argument d'inside(), world-sites.mjs) → noms de textures.
export const MATIERES_MONDE = Object.freeze({
  sevastopol: {ship: {sol: "tex_sev_sol_transit", mur: SEV}, medical: {sol: "tex_sev_sol_soins", mur: SEV}, industrial: {sol: "tex_sev_sol_usine", mur: SEV}},
  nostromo: {ship: NOS, industrial: NOS},
  fury161: {prison: FIO, industrial: FIO},
  hadley: {"*": {mur: "tex_hadley_mur"}}, "hadley-horde": {"*": {mur: "tex_hadley_mur"}},
  auriga: {"*": {mur: "tex_auriga_mur"}}
});
// Les ruches de tous les mondes : mur de résine (le sol de résine v1.22 reste).
const RUCHE = {mur: "tex_ruche_mur"};
export const PROPS_MONDE = Object.freeze({
  sevastopol: {console: "sev_console", bed: "sev_lit", tank: "sev_cuve", table: "sev_banc", archive_sealed: "sev_caisse"}
});
const prete = im => im?.complete && im.naturalWidth > 0 ? im : null;

// Zones d'intérieur seulement : l'extérieur garde ses terrains.
export function matiereMonde(world, zone) {
  if (!zone || zone.exterior) return null;
  const m = zone.theme === "hive" ? RUCHE : MATIERES_MONDE[world?.id]?.[zone.theme] ?? MATIERES_MONDE[world?.id]?.["*"];
  return m ? {sol: m.sol ? prete(imageV170(m.sol)) : null, mur: m.mur ? prete(imageV170(m.mur)) : null} : null;
}
export const propMonde = (world, sprite) => { const n = PROPS_MONDE[world?.id]?.[sprite]; return n ? prete(propV170(n)) : null; };
export const tuyaux = () => prete(imageV170("tex_tuyaux"));
// v1.72 : images d'une zone, prêtes ou non (streaming-v172.mjs les décode avant l'entrée dans la zone).
export function imagesMatiereZone(world, zone, alias = k => k) {
  if (!zone) return [];
  const m = zone.exterior ? null : zone.theme === "hive" ? RUCHE : MATIERES_MONDE[world?.id]?.[zone.theme] ?? MATIERES_MONDE[world?.id]?.["*"];
  const out = [m?.sol && imageV170(m.sol), m?.mur && imageV170(m.mur)];
  for (const p of zone.props ?? []) {
    if (p.kind === "pipe" || p.kind === "rail") out.push(imageV170("tex_tuyaux"));
    const n = PROPS_MONDE[world?.id]?.[alias(p.kind)];
    if (n) out.push(propV170(n));
  }
  return [...new Set(out.filter(Boolean))];
}
