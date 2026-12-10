// « Opération : Route de la Betty » (prototype v1.24).
// Cadre : l'Auriga et la Betty viennent d'Alien Resurrection (1997), canon de film. Le plan
// hangar → coursive → soute/salle des machines → rampe de la Betty est un LEVEL DESIGN ORIGINAL,
// pas un relevé de décor. La horde est la composition Aliens (1986) du prototype (f86Type) ; aucune
// créature de Resurrection (Newborn, Aliens clonés nageurs) n'est représentée.
// Trois objectifs successifs ; chacun lance un maintien sous la horde puis ouvre le sas suivant.
export const BETTY_MISSION = "mission_betty_route";
const COLS = 64, ROWS = 44, TILE = 32;
const tile = (x, y) => Object.freeze({x: (x + .5) * TILE, y: (y + .5) * TILE});

export const BETTY = Object.freeze({
  start: tile(5, 22),
  // Points d'interaction : console du hangar, disjoncteur de la soute, pupitre de pré-vol.
  objectives: Object.freeze([
    Object.freeze({id: "console", label: "Console du hangar", point: tile(14, 16), hold: 60 * 180, done: "Sas de la coursive ouvert."}),
    Object.freeze({id: "disjoncteur", label: "Disjoncteur de la soute", point: tile(43, 10), hold: 60 * 240, done: "Courant rétabli : sas de la rampe ouvert."}),
    Object.freeze({id: "prevol", label: "Pupitre de pré-vol de la Betty", point: tile(55, 12), hold: 60 * 240, done: "Moteurs chauds : embarquez sur la rampe."})
  ]),
  exit: tile(58, 24),
  enemyCap: 140,
  eliteTimes: Object.freeze([300, 600, 840]),
  eliteHp: Object.freeze([200, 260, 320]),
  minDistance: 300,
  // Bouches d'apparition par zone (conduits, sas de service, trappes de cale).
  mouths: Object.freeze([tile(3, 15), tile(16, 28), tile(3, 28), tile(29, 11), tile(29, 32), tile(44, 18), tile(33, 9),
    tile(44, 34), tile(33, 34), tile(60, 11), tile(60, 28), tile(51, 28)]),
  zones: Object.freeze([
    Object.freeze({label: "HANGAR DE L'AURIGA", rect: [2, 14, 16, 16]}),
    Object.freeze({label: "COURSIVE", rect: [26, 10, 6, 24]}),
    Object.freeze({label: "SOUTE", rect: [32, 8, 14, 12]}),
    Object.freeze({label: "SALLE DES MACHINES", rect: [32, 24, 14, 12]}),
    Object.freeze({label: "RAMPE DE LA BETTY", rect: [50, 10, 12, 20]})
  ]),
  // Obstacles pleins dessinés en caisses (fret, conteneurs, bloc moteur, train d'atterrissage).
  cargo: Object.freeze([[8, 19, 2, 2], [8, 24, 2, 2], [38, 12, 2, 3], [37, 28, 3, 3], [54, 17, 2, 2], [57, 19, 3, 2]]),
  // Sas fermés tant que l'objectif précédent n'est pas tenu.
  seals: Object.freeze([[18, 20, 2, 4], [46, 14, 2, 4]])
});

// Pas, toutes les 4 min, d'un contact de plus par paquet (3 au plus) ; intervalle de 1,5 s à 0,75 s.
export const bettyPack = seconds => Math.min(3, 1 + Math.floor(seconds / 240));
export const bettyInterval = (seconds, holding) => Math.max(45, (holding ? 80 : 95) - Math.floor(seconds / 16));

export function bettyGrid(step) {
  const map = new Uint8Array(COLS * ROWS);
  const rect = (x, y, w, h, v = 1) => { for (let r = y; r < y + h; r++) map.fill(v, r * COLS + x, r * COLS + x + w); };
  rect(2, 14, 16, 16);        // Hangar de l'Auriga.
  for (const [x, y, w, h] of BETTY.cargo) rect(x, y, w, h, 0); // Fret, conteneurs, bloc moteur, train.
  rect(18, 20, 8, 4);         // Sas 1 et couloir.
  rect(26, 10, 6, 24);        // Coursive de service.
  rect(32, 8, 14, 12);        // Soute.
  rect(32, 24, 14, 12);       // Salle des machines (boucle par la coursive).
  rect(40, 20, 3, 4);         // Échelle soute ↔ machines : seconde boucle.
  rect(46, 14, 4, 4);         // Sas 2 et couloir vers la rampe.
  rect(50, 10, 12, 20);       // Rampe et quai de la Betty.
  BETTY.seals.forEach(([x, y, w, h], i) => { if (step <= i) rect(x, y, w, h, 0); });
  return map;
}

export const bettyState = () => ({step: 0, holdUntil: 0});
export const bettyReady = run => run.betty.step >= BETTY.objectives.length;
export const bettyHolding = run => run.betty.holdUntil > 0;
export function bettyObjective(run) {
  const b = run.betty;
  if (bettyReady(run)) return "Embarquer sur la Betty";
  const o = BETTY.objectives[b.step];
  if (b.holdUntil) return o.label + " · " + Math.max(0, Math.ceil((b.holdUntil - run.tick) / 60)) + " s";
  return o.label;
}
export function bettyInstruction(run) {
  const b = run.betty;
  if (bettyReady(run)) return "La Betty est prête : rejoignez la rampe et interagissez (E) pour décoller.";
  const o = BETTY.objectives[b.step];
  if (b.holdUntil) return `Tenez la position (${o.label}) : ${Math.max(0, Math.ceil((b.holdUntil - run.tick) / 60))} s. La horde converge.`;
  return `Objectif : ${o.label}. Rejoignez la balise et interagissez (E).`;
}
