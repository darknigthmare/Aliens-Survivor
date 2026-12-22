// v1.72 — Streaming des zones de campagne (dessin seul, aucun état de partie).
// À chaque changement de zone : décodage anticipé (Image.decode) des images de la zone et de ses voisines
// par les portails, pour qu'aucune ne soit décodée au premier dessin (saccade à la porte) ; libération des
// niveaux de détail des images qui ne servent qu'à des zones à plus de `rayon` portails.
// shortcut: les images d'un monde restent chargées (préchargement du lot, build autonome) ; seuls le décodage
// et les caches dérivés sont pilotés. Passer au chargement paresseux si le poids d'un monde dépasse le budget mémoire.
import {libererLOD} from "./lod-v172.mjs";

export function zonesParDistance(world, depart) {
  const d = new Map([[depart, 0]]), file = [depart];
  while (file.length) {
    const id = file.shift(), z = world.zones.find(k => k.id === id);
    for (const p of z?.portals ?? []) if (!d.has(p.to)) { d.set(p.to, d.get(id) + 1); file.push(p.to); }
  }
  return d;
}

export function creerStreamer({images, decoder = im => im.decode?.(), liberer = libererLOD, rayon = 1}) {
  const decodees = new Set();
  let monde = null, zone = null;
  return (world, id) => {
    if (world === monde && id === zone) return null;
    monde = world; zone = id;
    const dist = zonesParDistance(world, id), proches = new Set(), stats = {decodees: 0, liberees: 0, zones: 0};
    for (const z of world.zones) if ((dist.get(z.id) ?? Infinity) <= rayon) { stats.zones++; for (const im of images(z, world)) proches.add(im); }
    for (const im of proches) if (!decodees.has(im)) {
      decodees.add(im); stats.decodees++;
      Promise.resolve().then(() => decoder(im)).catch(() => decodees.delete(im)); // image absente : on retentera
    }
    for (const im of [...decodees]) if (!proches.has(im)) { decodees.delete(im); liberer(im); stats.liberees++; }
    return stats;
  };
}
