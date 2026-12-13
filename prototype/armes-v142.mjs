import {drawIndividualWeapon} from "./individual-sprites-v145.mjs";
// Lot « Armes » v1.42 (BL-LORE-22, bible 176 §3) : armes manquantes des films, des jeux sous licence et de
// l'univers étendu. Registre : data/content-armes.v142.json (même contenu, contrôlé par le test et par
// scripts/validate_content_armes_v142.py).
//
// RÈGLES : l'objet (nom, source) vient de l'œuvre indiquée ; cadence, dégâts, rangs et évolution sont une
// ADAPTATION DE JEU. Les faits sont rappelés de mémoire : chacun reste « à vérifier sur l'œuvre ».
// VISUEL : BLOCKOUT. Formes originales simples tracées par code ; aucun dessin d'arme de la franchise n'est
// reproduit et aucune fidélité visuelle n'est déclarée. Le son reprend le repère synthétisé du motif de tir.
// MOTIFS : toutes ces armes entrent par un motif existant (spread, pierce, burst, cone, melee). Aucun
// motif nouveau n'est créé par ce lot.
import {missionFrame} from "./mission-frame.mjs";

export const ARMES_V142_DEFS = Object.freeze({
  weapon_combat_knife: {label: "Couteau de combat des Marines", source: "F86", canon: "canon_film", sourceStatus: "film_seen", pattern: "melee", mag: 1, interval: 26, reload: 1, range: 46, damage: 10, bonus: 3, half: 0.9, stun: 6, passive: "passive_precision", passiveLabel: "Précision", evolution: "Taille en éventail", era: 2179, visual: "BLOCKOUT"},
  weapon_backup_pistol: {label: "Pistolet d'appoint des Marines", source: "F86", canon: "canon_film", sourceStatus: "to_verify", pattern: "pierce", mag: 8, interval: 20, reload: 64, range: 300, damage: 12, bonus: 4, pierce: 0, passive: "passive_magazine", passiveLabel: "Chargeur tactique", evolution: "Tir de la dernière chance", era: 2179, visual: "BLOCKOUT"},
  weapon_hand_welder: {label: "Chalumeau portatif des Marines", source: "F86", canon: "canon_film", sourceStatus: "film_seen", pattern: "cone", mag: 18, interval: 14, reload: 100, range: 70, damage: 7, bonus: 2, half: 0.3, passive: "passive_fuel", passiveLabel: "Réservoir", evolution: "Cordon de soudure", era: 2179, visual: "BLOCKOUT"},
  weapon_harpoon_gun: {label: "Lance-harpon de la navette", source: "F79", canon: "canon_film", sourceStatus: "film_seen", pattern: "pierce", mag: 1, interval: 90, reload: 150, range: 420, damage: 34, bonus: 7, pierce: 3, passive: "passive_precision", passiveLabel: "Précision", evolution: "Filin d'ancrage", era: 2122, visual: "BLOCKOUT"},
  weapon_fiorina_torch: {label: "Torche de Fiorina", source: "F92", canon: "canon_film", sourceStatus: "film_seen", pattern: "melee", mag: 1, interval: 34, reload: 1, range: 58, damage: 9, bonus: 3, half: 0.8, stun: 10, passive: "passive_phosphor", passiveLabel: "Phosphore", evolution: "Brandon tournoyant", era: 2179, visual: "BLOCKOUT", incendiary: true},
  weapon_fiorina_axe: {label: "Hache d'incendie de Fiorina", source: "F92", canon: "canon_film", sourceStatus: "to_verify", pattern: "melee", mag: 1, interval: 50, reload: 1, range: 56, damage: 20, bonus: 5, half: 0.7, stun: 12, passive: "passive_precision", passiveLabel: "Précision", evolution: "Coup de fendoir", era: 2179, visual: "BLOCKOUT"},
  weapon_christie_sleeve_guns: {label: "Pistolets de manche de Christie", source: "F97", canon: "canon_film", sourceStatus: "to_verify", pattern: "burst", mag: 16, interval: 18, reload: 80, range: 300, damage: 6, bonus: 2, burst: 2, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Double dégainé", era: 2381, visual: "BLOCKOUT"},
  weapon_auriga_rifle: {label: "Fusil des soldats de l'Auriga", source: "F97", canon: "canon_film", sourceStatus: "to_verify", pattern: "burst", mag: 30, interval: 24, reload: 110, range: 350, damage: 5, bonus: 2, burst: 3, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Tir de cordon", era: 2381, visual: "BLOCKOUT"},
  weapon_auriga_flamethrower: {label: "Lance-flammes de l'Auriga", source: "F97", canon: "canon_film", sourceStatus: "to_verify", pattern: "cone", mag: 20, interval: 17, reload: 130, range: 150, damage: 9, bonus: 3, half: 0.4, passive: "passive_fuel", passiveLabel: "Réservoir", evolution: "Double jet", era: 2381, visual: "BLOCKOUT", incendiary: true},
  weapon_prometheus_carbine: {label: "Carabine de la sécurité du Prometheus", source: "P12", canon: "canon_film", sourceStatus: "to_verify", pattern: "burst", mag: 24, interval: 22, reload: 100, range: 340, damage: 7, bonus: 2, burst: 2, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Tir de périmètre", era: 2093, visual: "BLOCKOUT"},
  weapon_sevastopol_shotgun: {label: "Fusil à pompe de Sévastopol", source: "G14", canon: "licensed_game", sourceStatus: "game_seen", pattern: "spread", mag: 4, interval: 50, reload: 160, range: 200, damage: 8, bonus: 2, pellets: 5, arc: 0.55, passive: "passive_precision", passiveLabel: "Précision", evolution: "Décharge à bout portant", era: 2137, visual: "BLOCKOUT"},
  weapon_sevastopol_flamethrower: {label: "Lance-flammes de Sévastopol", source: "G14", canon: "licensed_game", sourceStatus: "game_seen", pattern: "cone", mag: 20, interval: 16, reload: 120, range: 140, damage: 9, bonus: 3, half: 0.42, passive: "passive_fuel", passiveLabel: "Réservoir", evolution: "Jet continu", era: 2137, visual: "BLOCKOUT", incendiary: true},
  weapon_maintenance_jack: {label: "Clé de maintenance", source: "G14", canon: "licensed_game", sourceStatus: "game_seen", pattern: "melee", mag: 1, interval: 44, reload: 1, range: 52, damage: 14, bonus: 4, half: 0.8, stun: 18, passive: "passive_circuits", passiveLabel: "Circuits", evolution: "Levier de coursive", era: 2137, visual: "BLOCKOUT"},
  weapon_m39_smg: {label: "Pistolet-mitrailleur M39", source: "G13", canon: "licensed_game", sourceStatus: "game_seen", pattern: "burst", mag: 48, interval: 20, reload: 95, range: 290, damage: 4, bonus: 2, burst: 4, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Balayage rapproché", era: 2179, visual: "BLOCKOUT"},
  weapon_mk221: {label: "Fusil tactique MK221", source: "G13", canon: "licensed_game", sourceStatus: "game_seen", pattern: "spread", mag: 6, interval: 40, reload: 150, range: 220, damage: 7, bonus: 2, pellets: 6, arc: 0.5, passive: "passive_magazine", passiveLabel: "Chargeur tactique", evolution: "Cadence de brèche", era: 2179, visual: "BLOCKOUT"},
  weapon_nsg23: {label: "Fusil d'assaut NSG 23", source: "G13", canon: "licensed_game", sourceStatus: "game_seen", pattern: "burst", mag: 36, interval: 22, reload: 110, range: 370, damage: 6, bonus: 2, burst: 3, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Rafale de contractuel", era: 2179, visual: "BLOCKOUT"},
  weapon_ocap91_volcan: {label: "Lance-flammes OCAP-91 Volcan", source: "G21", canon: "licensed_game", sourceStatus: "game_seen", pattern: "cone", mag: 22, interval: 16, reload: 125, range: 155, damage: 10, bonus: 3, half: 0.42, passive: "passive_fuel", passiveLabel: "Réservoir", evolution: "Nappe ardente", era: 2202, visual: "BLOCKOUT", incendiary: true},
  weapon_dt57_medved: {label: "DT-57 Medved", source: "G21", canon: "licensed_game", sourceStatus: "game_seen", pattern: "spread", mag: 5, interval: 44, reload: 140, range: 190, damage: 9, bonus: 2, pellets: 5, arc: 0.6, passive: "passive_precision", passiveLabel: "Précision", evolution: "Coup de bélier", era: 2202, visual: "BLOCKOUT"},
  weapon_xm99a: {label: "Fusil à plasma XM99A", source: "G23", canon: "licensed_game", sourceStatus: "to_verify", pattern: "pierce", mag: 5, interval: 75, reload: 170, range: 480, damage: 28, bonus: 6, pierce: 2, passive: "passive_precision", passiveLabel: "Précision", evolution: "Trait surchargé", era: 2198, visual: "BLOCKOUT"},
  weapon_ak4047: {label: "Fusil d'assaut AK-4047 de l'UPP", source: "EXT", canon: "extended", sourceStatus: "to_verify", pattern: "burst", mag: 32, interval: 21, reload: 105, range: 360, damage: 6, bonus: 2, burst: 3, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Feu de section", era: null, visual: "BLOCKOUT"}
});

export const ARMES_V142_BLOCKOUT = Object.freeze({
  weapon_combat_knife: {"forme": "lame", "longueur": 12, "epaisseur": 3, "teinte": "#c9d2d6"},
  weapon_backup_pistol: {"forme": "bloc", "longueur": 9, "epaisseur": 4, "teinte": "#8f979c"},
  weapon_hand_welder: {"forme": "tube", "longueur": 10, "epaisseur": 4, "teinte": "#d9a441"},
  weapon_harpoon_gun: {"forme": "tube", "longueur": 18, "epaisseur": 3, "teinte": "#b7b08f"},
  weapon_fiorina_torch: {"forme": "barre", "longueur": 16, "epaisseur": 3, "teinte": "#e8853a"},
  weapon_fiorina_axe: {"forme": "barre", "longueur": 17, "epaisseur": 4, "teinte": "#a8483c"},
  weapon_christie_sleeve_guns: {"forme": "bloc", "longueur": 8, "epaisseur": 6, "teinte": "#7d8791"},
  weapon_auriga_rifle: {"forme": "bloc", "longueur": 17, "epaisseur": 4, "teinte": "#5f6f7a"},
  weapon_auriga_flamethrower: {"forme": "tube", "longueur": 16, "epaisseur": 5, "teinte": "#c7702e"},
  weapon_prometheus_carbine: {"forme": "bloc", "longueur": 15, "epaisseur": 4, "teinte": "#8a8f7a"},
  weapon_sevastopol_shotgun: {"forme": "bloc", "longueur": 16, "epaisseur": 4, "teinte": "#6e6258"},
  weapon_sevastopol_flamethrower: {"forme": "tube", "longueur": 15, "epaisseur": 5, "teinte": "#d1812f"},
  weapon_maintenance_jack: {"forme": "barre", "longueur": 15, "epaisseur": 3, "teinte": "#9aa3a8"},
  weapon_m39_smg: {"forme": "bloc", "longueur": 12, "epaisseur": 4, "teinte": "#77806b"},
  weapon_mk221: {"forme": "bloc", "longueur": 16, "epaisseur": 5, "teinte": "#6b745f"},
  weapon_nsg23: {"forme": "bloc", "longueur": 17, "epaisseur": 4, "teinte": "#4f5560"},
  weapon_ocap91_volcan: {"forme": "tube", "longueur": 16, "epaisseur": 6, "teinte": "#cf6a2b"},
  weapon_dt57_medved: {"forme": "bloc", "longueur": 11, "epaisseur": 5, "teinte": "#7a6a5a"},
  weapon_xm99a: {"forme": "tube", "longueur": 19, "epaisseur": 5, "teinte": "#6fa8c9"},
  weapon_ak4047: {"forme": "bloc", "longueur": 17, "epaisseur": 4, "teinte": "#7c5a4a"}
});

export const ARMES_V142_IDS = Object.freeze(Object.keys(ARMES_V142_DEFS));
// Une arme a UNE seule source (bible 25 §1) ; forme attendue par WEAPON_SOURCES.
export const ARMES_V142_SOURCES = Object.freeze(Object.fromEntries(ARMES_V142_IDS.map(id => [id, Object.freeze([ARMES_V142_DEFS[id].source])])));
export const ARMES_V142_INCENDIARY = Object.freeze(ARMES_V142_IDS.filter(id => ARMES_V142_DEFS[id].incendiary));
// Code d'œuvre créé par ce lot (à entériner dans la bible 06).
export const CODES_SOURCE_V142 = Object.freeze({G23: "Aliens: Dark Descent (2023)"});

// Règle d'époque (bible 176 §5 et §7.3) : à Hadley, cadres « Le film » et « Avant le film », le matériel
// est de 2179. Une arme de ce lot d'une autre époque ou d'une autre sphère n'y est pas proposée ; elle
// sort dans la Survie de son propre film ou sous le cadre « Simulation » (règles de survival.mjs).
export const ANNEE_MARINES = 2179;
export const SOURCES_HADLEY = Object.freeze(["F86", "G13"]);
export function armeAdmiseParEpoque(missionId, weaponId) {
  const arme = ARMES_V142_DEFS[weaponId];
  if (!arme) return true;
  const cadre = missionFrame({mission: missionId});
  if (cadre?.id !== "film" && cadre?.id !== "before") return true;
  return arme.era === ANNEE_MARINES && SOURCES_HADLEY.includes(arme.source);
}

// Entrées du menu « Arme principale » ; le libellé affiche la source et le statut visuel.
export const armesV142MenuOptions = () => ARMES_V142_IDS.map(id => ({id, label: `${ARMES_V142_DEFS[id].label} · ${ARMES_V142_DEFS[id].source} · BLOCKOUT`}));

// Tracé BLOCKOUT : un rectangle plein devant le porteur, orienté selon sa visée. « lame » et « barre »
// finissent par un petit carré, « tube » par un trait d'embouchure. Rien d'autre : ce n'est pas un sprite.
// Arc de coup des lames (BLOCKOUT) : durée de référence en ticks, épaisseur, part de la portée.
export const LAME_ARC = Object.freeze({ticks: 10, width: 4, radius: .85});
export function drawArmeBlockout(ctx, run) {
  const forme = ARMES_V142_BLOCKOUT[run?.weaponId], p = run?.p;
  if (!forme || !p) return false;
  const cap = Number.isFinite(p.marineHeading) ? p.marineHeading : Number.isFinite(p.angle) ? p.angle : 0;
  const depart = (p.r ?? 8) * .6, {longueur, epaisseur, teinte} = forme;
  const painted = drawIndividualWeapon(ctx,run);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(cap);
  if (!painted) {
  ctx.fillStyle = teinte;
  ctx.fillRect(depart, -epaisseur / 2, longueur, epaisseur);
  if (forme.forme === "lame" || forme.forme === "barre") ctx.fillRect(depart + longueur - 2, -epaisseur / 2 - 1, 2, epaisseur + 2);
  ctx.strokeStyle = "#101418";
  ctx.lineWidth = 1;
  ctx.strokeRect(depart, -epaisseur / 2, longueur, epaisseur);
  if (forme.forme === "tube") { ctx.beginPath(); ctx.moveTo(depart + longueur, -epaisseur / 2 - 1); ctx.lineTo(depart + longueur, epaisseur / 2 + 1); ctx.stroke(); }
  }
  // Arme blanche à lame : arc de coup bref, tant que dure l'effet de mêlée posé par le moteur.
  if (forme.forme === "lame") for (const e of run.effects ?? []) {
    if (e.kind !== "prod" || !(e.until > run.tick)) continue;
    const reste = Math.min(1, (e.until - run.tick) / LAME_ARC.ticks), ecart = e.angle - cap;
    ctx.globalAlpha = .35 + .65 * reste;
    ctx.lineCap = "round";
    for (const [largeur, couleur] of [[LAME_ARC.width + 3, "#101418"], [LAME_ARC.width, "#f2f6f8"]]) {
      ctx.strokeStyle = couleur; ctx.lineWidth = largeur;
      ctx.beginPath(); ctx.arc(0, 0, e.range * LAME_ARC.radius, ecart - e.half, ecart - e.half + e.half * 2 * (1 - reste * .6)); ctx.stroke();
    }
    ctx.strokeStyle = teinte; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(depart, 0); ctx.lineTo(e.range * LAME_ARC.radius, 0); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  return true;
}
