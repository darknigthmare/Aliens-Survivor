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
  rain_carradine: "Rain Carradine"
});

const equipment = {
  jenette_vasquez: "weapon_m56",
  mark_drake: "weapon_m56",
  dwayne_hicks: "weapon_m41a",
  ellen_ripley: "weapon_m240",
  william_hudson: "weapon_motion_tracker",
  rain_carradine: "weapon_f44aa"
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
