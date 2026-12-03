export const SMARTGUN_CREW = Object.freeze({
  marine: "Marine colonial",
  jenette_vasquez: "Jenette Vasquez",
  mark_drake: "Mark Drake"
});

export function crewAllowed(crewId, weaponId) {
  return crewId === "marine" ||
    (weaponId === "weapon_m56" && Object.hasOwn(SMARTGUN_CREW, crewId));
}

export function fillCrewSelect(select) {
  for (const [id, name] of Object.entries(SMARTGUN_CREW)) {
    select.add(new Option(name, id));
  }
}
