// BL-COH-32 : ordres de mission propres à la horde. Lecture seule, aucune
// progression des objectifs de l'Exploration libre ni modification des saves.
import {HORDE} from "./world-horde.mjs";

export const hordeClock = seconds => {
  const t = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
};

export function hordeOrders(world, s) {
  if (!world.horde || !s.horde) return null;
  const remaining = Math.max(0, HORDE.duration - s.horde.elapsed);
  return {
    goal: world.extraction,
    ready: remaining === 0,
    objective: remaining ? "Tenir encore " + hordeClock(remaining) : world.extraction.label,
    instruction: remaining
      ? "Tir automatique à pied. Éliminez les contacts, choisissez vos améliorations et préparez le repli vers la plateforme."
      : "Dropship en attente. Rejoignez la plateforme à pied ou à bord : l’extraction est automatique.",
    progress: hordeClock(Math.min(s.horde.elapsed, HORDE.duration)) + " / " + hordeClock(HORDE.duration)
      + " · " + s.visited.length + " / " + world.zones.length + " secteurs visités"
  };
}
