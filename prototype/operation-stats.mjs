// BL-COH-42 : succès de Bishop (bible 22 §4), interprétation mécanique originale.
// Seules les deux Opérations à horde/build sont éligibles, pas les exercices courts.
import {QUEEN_OPERATION} from "./queen-site.mjs";
import {BETTY_MISSION} from "./betty.mjs";

export const isOperation = id => id === QUEEN_OPERATION || id === BETTY_MISSION;
export const newOperationStats = (tracked = true) => ({acid: 0, tracked});

export function validOperationStats(v) {
  return !!v && typeof v === "object" && !Array.isArray(v)
    && Object.keys(v).sort().join() === "acid,tracked"
    && typeof v.tracked === "boolean" && Number.isFinite(v.acid)
    && v.acid >= 0 && v.acid <= Number.MAX_SAFE_INTEGER;
}

// Compte les PV effectivement perdus : une flaque traversée pendant l'invulnérabilité
// n'est pas une blessure. Guérir ensuite n'efface jamais ce compteur.
export function recordAcidLoss(run, hpBefore) {
  const lost = Math.max(0, hpBefore - run.p.hp);
  if (run.stats) run.stats.acid += lost;
  if (run.operationStats) run.operationStats.acid += lost;
}

export const cleanOperation = run => isOperation(run.missionId) && run.state === "won"
  && validOperationStats(run.operationStats) && run.operationStats.tracked
  && run.operationStats.acid === 0;
