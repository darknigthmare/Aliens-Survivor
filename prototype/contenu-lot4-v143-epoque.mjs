// Quatrième lot v1.43 : règle d'époque des armes (bible 176 §5 et §7.3). C'est la MÊME règle que celle des
// trois premiers lots : sous les cadres « Le film » et « Avant le film » (Hadley), seul le matériel de 2179
// de la sphère du film sort ; le reste sort sous le cadre « Simulation » selon les règles de survival.mjs.
// Fichier séparé des données pour éviter un cycle d'import.
import {missionFrame} from "./mission-frame.mjs";
import {ANNEE_MARINES, SOURCES_HADLEY} from "./armes-v142.mjs";
import {LOT4_ARMES_DEFS} from "./contenu-lot4-v143.mjs";

export function lot4ArmeAdmise(missionId, weaponId) {
  const arme = LOT4_ARMES_DEFS[weaponId];
  if (!arme) return true;
  const cadre = missionFrame({mission: missionId});
  if (cadre?.id !== "film" && cadre?.id !== "before") return true;
  return arme.era === ANNEE_MARINES && SOURCES_HADLEY.includes(arme.source);
}
