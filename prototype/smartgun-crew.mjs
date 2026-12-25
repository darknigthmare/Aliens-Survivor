import {ARCHETYPE_EQUIPMENT} from "./archetypes-v142.mjs";
export const SMARTGUN_CREW = Object.freeze({
  marine: "Marine colonial",
  jenette_vasquez: "Jenette Vasquez",
  mark_drake: "Mark Drake"
});

export const COLONIAL_CREW = Object.freeze({
  ...SMARTGUN_CREW,
  dwayne_hicks: "Dwayne Hicks",
  ellen_ripley: "Ellen Ripley",
  william_hudson: "William Hudson",
  rain_carradine: "Rain Carradine",
  // v1.25 : classes USCM, synthétiques jouables et classes génériques (heroes.mjs).
  sergeant_apone: "Sgt. Al Apone",
  robert_frost: "Pvt. Ricco Frost",
  cpl_dietrich: "Cpl. Dietrich",
  lieutenant_gorman: "Lt. Gorman",
  cpl_ferro: "Cpl. Ferro",
  bishop: "Bishop",
  annalee_call: "Annalee Call",
  walter: "Walter",
  class_scout: "Éclaireur",
  class_tech: "Technicien",
  // BL-LORE-20 : quatre personnages d'Aliens (1986), dessin de Marine existant.
  carter_burke: "Carter Burke",
  spunkmeyer: "Spunkmeyer",
  wierzbowski: "Wierzbowski",
  crowe: "Crowe",
  // BL-LORE-22 : archétypes aux noms génériques (archetypes-v142.mjs), dessin de Marine existant (BLOCKOUT).
  arch_apc_driver: "Conducteur de blindé",
  arch_ship_armorer: "Armurier de bord",
  arch_synth_2122: "Synthétique de bord (2122)",
  arch_synth_2093: "Synthétique d'expédition (2093)",
  arch_synth_2142: "Synthétique de station (2142)",
  arch_inmate: "Détenu de la fonderie",
  arch_tug_crew: "Équipier de remorqueur",
  arch_expedition_scientist: "Scientifique d'expédition",
  arch_scavenger: "Récupérateur de station",
  arch_colonist: "Colon de l'expédition",
  arch_company_scientist: "Scientifique de la Compagnie"
});

const equipment = {
  jenette_vasquez: "weapon_m56",
  mark_drake: "weapon_m56",
  dwayne_hicks: "weapon_m41a",
  ellen_ripley: "weapon_m240",
  william_hudson: "weapon_motion_tracker",
  rain_carradine: "weapon_f44aa",
  sergeant_apone: "weapon_m41a",
  robert_frost: "weapon_grenades",
  cpl_dietrich: "weapon_m41a",
  lieutenant_gorman: "weapon_pistol",
  cpl_ferro: "weapon_pistol",
  bishop: "weapon_motion_tracker",
  annalee_call: "weapon_auriga_pistol",
  walter: "weapon_covenant_rifle",
  class_scout: "weapon_m42a",
  class_tech: "weapon_mines",
  // BL-LORE-20 : armes existantes de la sphère d'Aliens (1986). Attribution de jeu (ADAPTED_GAMEPLAY) :
  // l'arme vue de chaque personnage reste à vérifier par plan (BL-LORE-08).
  carter_burke: "weapon_pistol",
  spunkmeyer: "weapon_pistol",
  wierzbowski: "weapon_m41a",
  crowe: "weapon_m41a",
  ...ARCHETYPE_EQUIPMENT
};

export const defaultCrew = weaponId => weaponId === "weapon_f44aa" ? "rain_carradine" : "marine";

export function crewAllowed(crewId, weaponId) {
  return crewId === defaultCrew(weaponId) || (Object.hasOwn(equipment,crewId) && equipment[crewId] === weaponId);
}

export function fillCrewSelect(select, weaponId = "weapon_m56", preferred = select.value) {
  select.replaceChildren();
  for (const [id, name] of Object.entries(COLONIAL_CREW)) {
    if (crewAllowed(id,weaponId)) select.add(new Option(name,id));
  }
  select.value = crewAllowed(preferred,weaponId) ? preferred : defaultCrew(weaponId);
  return select.options.length > 1 || select.value !== "marine";
}
