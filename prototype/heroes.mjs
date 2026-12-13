// Hero identities for Survie, Extraction and Archives (bible 07_ABILITIES §5).
// Every passive and active ability is a gameplay adaptation, never a film fact.
// Values are prototype tuning, measured in simulation ticks (60 per second).

import {archetypeFactor,archetypeAcidImmune,archetypeRegen,archetypeEffect} from "./archetypes-v142.mjs";

export const HERO_TICK = 60;

export const HERO_DEFS = Object.freeze({
  marine: {
    name: "Marine colonial",
    passive: "Polyvalent : seul à pouvoir partir avec n’importe quelle arme.",
    active: {id: "sprint", label: "Sprint", cooldown: 20 * HERO_TICK, duration: 3 * HERO_TICK,
      effect: "Vitesse +60 % pendant 3 s."}
  },
  dwayne_hicks: {
    name: "Dwayne Hicks",
    passive: "Discipline de tir : le M41A tire 10 % plus vite.",
    active: {id: "cover_order", label: "Ordre de couverture", cooldown: 45 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : toutes les armes +25 % de dégâts et 20 % plus rapides."}
  },
  jenette_vasquez: {
    name: "Jenette Vasquez",
    passive: "Chasseuse d’élites : +15 % de dégâts contre les élites et la Reine.",
    active: {id: "sustained_fire", label: "Feu nourri", cooldown: 50 * HERO_TICK, duration: 5 * HERO_TICK,
      effect: "5 s : cadence doublée, déplacement −30 %."}
  },
  mark_drake: {
    name: "Mark Drake",
    passive: "Position de tir : immobile, toutes les armes tirent 8 % plus vite.",
    active: {id: "heavy_lock", label: "Verrouillage lourd", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : les ennemis à moins de 220 px sont ralentis de 50 % et subissent +15 % de dégâts."}
  },
  william_hudson: {
    name: "William Hudson",
    passive: "Détecteur permanent : le boîtier affiche les contacts à 350 px en continu. Part avec un M41A de secours.",
    active: {id: "tracker_sweep", label: "Balayage M314", cooldown: 40 * HERO_TICK, duration: 8 * HERO_TICK,
      effect: "8 s : détection à 900 px, tous les contacts subissent +15 % de dégâts."}
  },
  ellen_ripley: {
    name: "Ellen Ripley",
    passive: "Sang-froid : le M240 crache ses flammes 15 % plus souvent.",
    active: {id: "improvise", label: "Improvisation", cooldown: 60 * HERO_TICK, duration: 1,
      effect: "Trois charges explosent autour d’elle et elle récupère 25 PV."}
  },
  rain_carradine: {
    name: "Rain Carradine",
    passive: "Agilité : vitesse de déplacement +10 %.",
    active: {id: "andy_link", label: "Coordination avec Andy", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : les ennemis à moins de 260 px sont ralentis de 50 %."}
  },
  // ---- v1.25 : classes et personnages USCM d'Aliens (1986), synthétiques jouables, classes génériques.
  // Les rôles viennent du film (sergent, démolition, infirmière, officier, pilote, synthétique de bord) ;
  // passifs et capacités sont des adaptations de gameplay, jamais des faits de film.
  sergeant_apone: {
    name: "Sgt. Al Apone", classId: "sergent",
    passive: "Meneur : +5 % de dégâts par arme équipée.",
    active: {id: "formation", label: "Formation", cooldown: 60 * HERO_TICK, duration: 10 * HERO_TICK,
      effect: "Deux sentinelles de soutien se déploient autour de lui pendant 10 s."}
  },
  robert_frost: {
    name: "Pvt. Ricco Frost", classId: "demolition",
    passive: "Artificier : rayon des explosions +20 %.",
    active: {id: "charges", label: "Charges maîtrisées", cooldown: 45 * HERO_TICK, duration: 1,
      effect: "Pose trois mines armées autour de lui."}
  },
  cpl_dietrich: {
    name: "Cpl. Dietrich", classId: "medic",
    passive: "Infirmière de combat : régénère 1 PV toutes les 3 s.",
    active: {id: "medkit", label: "Trousse de combat", cooldown: 50 * HERO_TICK, duration: 1,
      effect: "Rend 40 PV et retire les effets de ralentissement."}
  },
  lieutenant_gorman: {
    name: "Lt. Gorman", classId: "officier",
    passive: "Briefing tactique : +10 % d'XP.",
    active: {id: "command", label: "Commandement", cooldown: 50 * HERO_TICK, duration: 8 * HERO_TICK,
      effect: "8 s : toutes les armes tirent 30 % plus vite."}
  },
  cpl_ferro: {
    name: "Cpl. Ferro", classId: "pilote",
    passive: "Pilote : vitesse de déplacement +8 %.",
    active: {id: "strafing_run", label: "Passage de mitraillage", cooldown: 55 * HERO_TICK, duration: 1,
      effect: "Le dropship pilonne une ligne de six impacts devant elle."}
  },
  bishop: {
    name: "Bishop", classId: "synthetique",
    passive: "Synthétique : insensible à l'acide au sol. Part avec une sentinelle automatique en soutien.",
    active: {id: "diagnostic", label: "Diagnostic", cooldown: 45 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : détection à 900 px et +20 % de dégâts."}
  },
  annalee_call: {
    name: "Annalee Call", classId: "synthetique",
    passive: "Auton : les armes de soutien tirent 10 % plus vite.",
    active: {id: "override", label: "Prise de contrôle", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : les synthétiques ennemis sont neutralisés, les autres ralentis de 50 % à moins de 300 px."}
  },
  walter: {
    name: "Walter", classId: "synthetique",
    passive: "Synthétique : −15 % de dégâts reçus.",
    active: {id: "guardian", label: "Garde rapprochée", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : −60 % de dégâts reçus."}
  },
  class_scout: {
    name: "Éclaireur", classId: "eclaireur",
    passive: "Optique : portée des armes +20 %.",
    active: {id: "precision", label: "Tir de précision", cooldown: 40 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : +40 % de dégâts."}
  },
  class_tech: {
    name: "Technicien", classId: "technicien",
    passive: "Maintenance : rechargement 20 % plus rapide.",
    active: {id: "rapid_deploy", label: "Déploiement rapide", cooldown: 45 * HERO_TICK, duration: 1,
      effect: "Pose immédiatement une sentinelle automatique."}
  },
  // ---- BL-LORE-20 (bible 175 §7, décision 19) : quatre personnages d'Aliens (1986) rendus jouables.
  // Seuls les noms viennent du film. Passifs, capacités, armes de départ et conditions de déblocage sont des
  // RÈGLES ORIGINALES DU JEU (ORI) : aucune n'est un fait de film. Grades non affichés (à vérifier au générique).
  // Aucun dessin propre : ces héros utilisent le dessin de Marine existant.
  carter_burke: {
    name: "Carter Burke", classId: "representant",
    passive: "Prime de risque : +8 % d'XP.",
    active: {id: "calculated_retreat", label: "Repli calculé", cooldown: 45 * HERO_TICK, duration: 4 * HERO_TICK,
      effect: "4 s : vitesse +40 % et −30 % de dégâts reçus."}
  },
  spunkmeyer: {
    name: "Spunkmeyer", classId: "chef_de_soute",
    passive: "Chef de soute : rechargement 12 % plus rapide.",
    active: {id: "loadmaster", label: "Cadence de soute", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : toutes les armes tirent 25 % plus vite."}
  },
  wierzbowski: {
    name: "Wierzbowski", classId: "fusilier",
    passive: "Tenir la ligne : −10 % de dégâts reçus.",
    active: {id: "barrage", label: "Tir de barrage", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : les ennemis à moins de 200 px sont ralentis de 40 %."}
  },
  crowe: {
    name: "Crowe", classId: "fusilier",
    passive: "Charges lourdes : rayon des explosions +10 %.",
    active: {id: "vanguard", label: "Avant-garde", cooldown: 45 * HERO_TICK, duration: 5 * HERO_TICK,
      effect: "5 s : +30 % de dégâts contre les ennemis à moins de 200 px."}
  },
  // ---- BL-LORE-22 (bible 176 §4) : archétypes jouables aux noms génériques. Aucun personnage d'une œuvre.
  // Les nombres (multiplicateurs, rayons, effets) sont dans archetypes-v142.mjs ; passifs, capacités, armes de
  // départ et déblocages sont des RÈGLES ORIGINALES DU JEU. Dessin de Marine existant, statut visuel BLOCKOUT.
  arch_apc_driver: {
    name: "Conducteur de blindé", classId: "conducteur",
    passive: "Habitué au blindage : −8 % de dégâts reçus.",
    active: {id: "armored_push", label: "Percée", cooldown: 50 * HERO_TICK, duration: 5 * HERO_TICK,
      effect: "5 s : vitesse +30 % et −40 % de dégâts reçus."}
  },
  arch_ship_armorer: {
    name: "Armurier de bord", classId: "armurier",
    passive: "Râtelier d'armes : rechargement 10 % plus rapide.",
    active: {id: "ammo_run", label: "Ravitaillement", cooldown: 55 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : toutes les armes tirent 25 % plus vite."}
  },
  arch_synth_2122: {
    name: "Synthétique de bord (2122)", classId: "synthetique_2122",
    passive: "Châssis synthétique : −10 % de dégâts reçus.",
    active: {id: "cold_analysis", label: "Analyse froide", cooldown: 45 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : détection à 900 px et +15 % de dégâts."}
  },
  arch_synth_2093: {
    name: "Synthétique d'expédition (2093)", classId: "synthetique_2093",
    passive: "Relevés continus : +6 % d'XP.",
    active: {id: "survey_scan", label: "Relevé de terrain", cooldown: 50 * HERO_TICK, duration: 8 * HERO_TICK,
      effect: "8 s : détection à 900 px ; les ennemis à moins de 240 px sont ralentis de 40 %."}
  },
  arch_synth_2142: {
    name: "Synthétique de station (2142)", classId: "synthetique_2142",
    passive: "Synthétique : insensible à l'acide au sol.",
    active: {id: "directive_lock", label: "Directive prioritaire", cooldown: 55 * HERO_TICK, duration: 5 * HERO_TICK,
      effect: "5 s : −50 % de dégâts reçus."}
  },
  arch_inmate: {
    name: "Détenu de la fonderie", classId: "detenu",
    passive: "Coursives connues : vitesse de déplacement +6 %.",
    active: {id: "bait_run", label: "Course d'appât", cooldown: 40 * HERO_TICK, duration: 4 * HERO_TICK,
      effect: "4 s : vitesse +50 %."}
  },
  arch_tug_crew: {
    name: "Équipier de remorqueur", classId: "equipage_remorqueur",
    passive: "Routine de bord : toutes les armes tirent 6 % plus vite.",
    active: {id: "bulkhead_drill", label: "Procédure de cloison", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : les ennemis à moins de 220 px sont ralentis de 50 %."}
  },
  arch_expedition_scientist: {
    name: "Scientifique d'expédition", classId: "scientifique",
    passive: "Carnet de terrain : +10 % d'XP.",
    active: {id: "field_treatment", label: "Soins de terrain", cooldown: 55 * HERO_TICK, duration: 1,
      effect: "Rend 40 PV et retire les effets de ralentissement."}
  },
  arch_scavenger: {
    name: "Récupérateur de station", classId: "recuperateur",
    passive: "Œil du ferrailleur : portée des armes +10 %.",
    active: {id: "jury_rig", label: "Bricolage", cooldown: 45 * HERO_TICK, duration: 5 * HERO_TICK,
      effect: "5 s : +25 % de dégâts."}
  },
  arch_colonist: {
    name: "Colon de l'expédition", classId: "colon",
    passive: "Endurance : régénère 1 PV toutes les 4 s.",
    active: {id: "camp_stand", label: "Tenir le campement", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : −30 % de dégâts reçus et +15 % de dégâts contre les ennemis à moins de 200 px."}
  },
  arch_company_scientist: {
    name: "Scientifique de la Compagnie", classId: "scientifique_compagnie",
    passive: "Prélèvements : +6 % de dégâts.",
    active: {id: "containment_protocol", label: "Protocole de confinement", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : les ennemis à moins de 260 px sont ralentis de 45 % et subissent +10 % de dégâts."}
  }
});

// Classes USCM (bible 07 §5, v1.25). « source » : rôle vu dans Aliens (1986) ou création originale.
export const USCM_CLASSES = Object.freeze({
  fusilier: {label: "Fusilier", source: "F86", heroes: ["marine", "dwayne_hicks", "wierzbowski", "crowe"]},
  smartgunner: {label: "Smartgunner", source: "F86", heroes: ["jenette_vasquez", "mark_drake"]},
  comtech: {label: "Technicien de communication", source: "F86", heroes: ["william_hudson"]},
  sergent: {label: "Sergent", source: "F86", heroes: ["sergeant_apone"]},
  demolition: {label: "Démolition", source: "F86", heroes: ["robert_frost"]},
  medic: {label: "Infirmier de combat", source: "F86", heroes: ["cpl_dietrich"]},
  officier: {label: "Officier", source: "F86", heroes: ["lieutenant_gorman"]},
  pilote: {label: "Pilote de dropship", source: "F86", heroes: ["cpl_ferro"]},
  synthetique: {label: "Synthétique", source: "F86", heroes: ["bishop", "annalee_call", "walter"]},
  // BL-LORE-20 : rôles vus dans Aliens (1986) ; les règles de jeu associées sont ORI.
  chef_de_soute: {label: "Chef de soute", source: "F86", heroes: ["spunkmeyer"]},
  representant: {label: "Représentant de la compagnie", source: "F86", heroes: ["carter_burke"]},
  eclaireur: {label: "Éclaireur", source: "ORI", heroes: ["class_scout"]},
  technicien: {label: "Technicien", source: "ORI", heroes: ["class_tech"]}
});

export const heroDefinition = crewId => HERO_DEFS[crewId] ?? null;

export function heroState() {
  return {ready: 0, until: 0, uses: 0};
}

export function validHeroState(h, tick) {
  const int = v => Number.isSafeInteger(v) && v >= 0;
  return h !== null && typeof h === "object" && !Array.isArray(h) &&
    Object.keys(h).length === 3 && int(h.ready) && int(h.until) && int(h.uses) &&
    h.until <= tick + 60 * HERO_TICK && h.ready <= tick + 90 * HERO_TICK;
}

const activeId = s => heroDefinition(s.crewId)?.active.id;
export const heroActive = (s, id) => Boolean(s.hero) && activeId(s) === id && s.tick < s.hero.until;
// BL-LORE-22 : multiplicateur d'un archétype (archetypes-v142.mjs) ; vaut 1 pour tout autre opérateur.
const arch = (s, stat, d = 0) => archetypeFactor(stat, s.crewId, Boolean(s.hero) && s.tick < s.hero.until, d);
export const heroCooldownLeft = s => s.hero ? Math.max(0, s.hero.ready - s.tick) : 0;

// Activation is refused while paused, outside a run or during cooldown.
export function triggerHero(s, effects) {
  const def = heroDefinition(s.crewId);
  if (!def || !s.hero || s.state !== "run" || s.paused || s.tick < s.hero.ready) return false;
  s.hero.ready = s.tick + def.active.cooldown;
  s.hero.until = s.tick + def.active.duration;
  s.hero.uses++;
  if (def.active.id === "improvise") effects.improvise?.();
  if (def.active.id === "tracker_sweep" || def.active.id === "diagnostic") effects.sweep?.(900, def.active.duration);
  if (["formation", "charges", "medkit", "strafing_run", "override", "rapid_deploy"].includes(def.active.id)) effects[def.active.id]?.();
  const fx = archetypeEffect(s.crewId);
  if (fx === "sweep") effects.sweep?.(900, def.active.duration); else if (fx) effects[fx]?.();
  return true;
}

// Damage multiplier applied once per hit inside hurtEnemy.
export function heroDamageFactor(s, e, p) {
  let f = 1;
  const elite = e.type === "elite" || e.type === "queen" || e.finalElite === true;
  if (s.crewId === "jenette_vasquez" && elite) f *= 1.15;
  if (heroActive(s, "cover_order")) f *= 1.25;
  if (heroActive(s, "tracker_sweep")) f *= 1.15;
  if (heroActive(s, "heavy_lock") && Math.hypot(e.x - p.x, e.y - p.y) < 220) f *= 1.15;
  if (s.crewId === "sergeant_apone") f *= 1 + .05 * (1 + (s.supportWeapons?.length ?? 0));
  if (heroActive(s, "diagnostic")) f *= 1.2;
  if (heroActive(s, "precision")) f *= 1.4;
  if (heroActive(s, "vanguard") && Math.hypot(e.x - p.x, e.y - p.y) < 200) f *= 1.3;
  return f * arch(s, "damage", Math.hypot(e.x - p.x, e.y - p.y));
}

// Interval multiplier applied when a weapon sets its cooldown after a shot.
export function heroIntervalFactor(s, weaponId) {
  let f = 1;
  if (s.crewId === "dwayne_hicks" && weaponId === "weapon_m41a") f *= .9;
  if (s.crewId === "ellen_ripley" && weaponId === "weapon_m240") f *= .85;
  if (s.crewId === "mark_drake" && s.p.marineLastStep < s.tick - 1) f *= .92;
  if (heroActive(s, "cover_order")) f *= .8;
  if (heroActive(s, "sustained_fire")) f *= .5;
  if (heroActive(s, "command")) f *= .7;
  if (heroActive(s, "loadmaster")) f *= .75;
  if (s.crewId === "annalee_call" && weaponId !== s.weaponId) f *= .9;
  return f * arch(s, "interval");
}

export function heroSpeedFactor(s) {
  let f = 1;
  if (s.crewId === "rain_carradine") f *= 1.1;
  if (s.crewId === "cpl_ferro") f *= 1.08;
  if (heroActive(s, "sprint")) f *= 1.6;
  if (heroActive(s, "sustained_fire")) f *= .7;
  if (heroActive(s, "calculated_retreat")) f *= 1.4;
  return f * arch(s, "speed");
}

export function heroEnemySpeedFactor(s, e) {
  const p = s.p, d = Math.hypot(e.x - p.x, e.y - p.y);
  if (heroActive(s, "heavy_lock") && d < 220) return .5;
  if (heroActive(s, "andy_link") && d < 260) return .5;
  if (heroActive(s, "override") && d < 300) return .5;
  if (heroActive(s, "barrage") && d < 200) return .6;
  return arch(s, "enemySpeed", d);
}

// Hudson keeps a short, permanent tracker field.
export function heroRadar(s) {
  if (s.crewId !== "william_hudson") return;
  // A wider pulse (weapon or sweep) still running is left untouched.
  if (s.radarUntil > s.tick + 2 && s.radarRange >= 350) return;
  s.radarUntil = s.tick + 2;
  s.radarRange = 350;
}

// v1.25 : passifs des nouveaux héros lus par core.mjs.
export function heroDamageTakenFactor(s) {
  let f = 1;
  if (s.crewId === "walter") f *= .85;
  if (heroActive(s, "guardian")) f *= .4;
  if (s.crewId === "wierzbowski") f *= .9;
  if (heroActive(s, "calculated_retreat")) f *= .7;
  return f * arch(s, "taken");
}
export const heroAcidImmune = s => s.crewId === "bishop" || archetypeAcidImmune(s.crewId);
export const heroBlastFactor = s => (s.crewId === "robert_frost" ? 1.2 : s.crewId === "crowe" ? 1.1 : 1) * arch(s, "blast");
export const heroRangeFactor = s => (s.crewId === "class_scout" ? 1.2 : 1) * arch(s, "range");
export const heroReloadFactor = s => (s.crewId === "class_tech" ? .8 : s.crewId === "spunkmeyer" ? .88 : 1) * arch(s, "reload");
export const heroXpFactor = s => (s.crewId === "lieutenant_gorman" ? 1.1 : s.crewId === "carter_burke" ? 1.08 : 1) * arch(s, "xp");
export const heroRegen = s => (s.crewId === "cpl_dietrich" && s.tick % 180 === 0 ? 1 : 0) + archetypeRegen(s.crewId, s.tick);
