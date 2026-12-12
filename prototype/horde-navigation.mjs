// BL-COH-32 : ordres de mission propres à la horde. Lecture seule, aucune
// progression des objectifs de l'Exploration libre ni modification des saves.
import {HORDE,onHordePad} from "./world-horde.mjs";

export const hordeClock = seconds => {
  const t = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
};

export function hordeOrders(world, s) {
  if (!world.horde || !s.horde) return null;
  const h = s.horde, remaining = Math.max(0, HORDE.duration - h.elapsed);
  const holding = h.hold > 0 && s.result === "playing";
  const holdRemaining = Math.ceil(Math.max(0, HORDE.holdDuration - h.hold));
  const objective = holding ? "Défendre la plateforme · " + holdRemaining + " s"
    : remaining ? "Tenir encore " + hordeClock(remaining)
    : s.seat >= 0 ? "Rejoindre la plateforme et descendre"
    : onHordePad(world,s) ? "Appeler le dropship" : world.extraction.label;
  const instruction = holding
    ? "Restez dans le cercle à pied. Quitter la zone ou embarquer annule l’appel."
    : (remaining ? "Après " + hordeClock(HORDE.duration) + ", rejoignez la plateforme. " : "Plateforme ouverte. ")
      + "À pied, utilisez Interagir dans le cercle et défendez-le " + HORDE.holdDuration + " s.";
  return {
    goal: world.extraction,
    ready: remaining === 0,
    holding, holdRemaining, objective, instruction,
    progress: hordeClock(Math.floor(h.elapsed)) + " · Niveau " + h.level + " · " + h.kills + " élimination" + (h.kills>1?"s":"")
      + " · " + s.visited.length + " / " + world.zones.length + " secteurs visités"
  };
}
