// BL-COH-44, sector revision 3. ORIGINAL gameplay architecture inspired by each place.
// These are authored survivor arenas, not surveyed film-set plans or 1:1 reconstructions.
// Room order follows the six labels in film-sectors.mjs. Everything is expressed in 32 px tiles
// except public interaction/fixture points, which use world pixels like the simulation.

const COLS = 64, ROWS = 44, TILE = 32;
const point = (x, y) => ({x: (x + .5) * TILE, y: (y + .5) * TILE});
const middle = ([x, y, w, h]) => [x + (w >> 1), y + (h >> 1)];
const node = (id, tile) => ({id, ...point(...tile)});
const module = (label, room, carve, kind, flags = {}) => ({
  label, room, carve: [...carve, ...(room ? [room] : [])],
  vent: room ? middle(room) : flags.vent ?? null,
  nest: Boolean(flags.nest), loop: Boolean(flags.loop),
  props: kind && room ? [[kind, ...middle(room)]] : []
});

function site(def) {
  const {rooms} = def, centres = rooms.map(middle);
  const start = centres[0], exit = centres[4], terminal = centres[1];
  const caches = [2, 3, 5].map((r, i) => node(["cache_infirmary", "cache_workshop", "cache_technical"][i], centres[r]));
  const vents = [0, 1, 3].map((r, i) => node("vent_" + i, centres[r]));
  const tunnels = [2, 4, 5].map((r, i) => node("tunnel_" + i, centres[r]));
  const scaffolds = [0, 1, 3].map((r, i) => node("scaffold_" + i, [rooms[r][0] + 3, rooms[r][1] + rooms[r][3] - 3]));
  const rails = [0, 3].map((r, i) => {
    const [x, y, w, h] = rooms[r];
    return {id: "rail_" + i, from: point(x + 3, y + h - 3), to: point(x + w - 4, y + h - 3)};
  });
  const freight = [0, 3].map((r, i) => {
    const [x, y, w] = rooms[r];
    return {id: "freight_" + i, x: i ? x + w - 3 : x + 1, y: y + 1, w: 2, h: 2};
  });
  const innerZone = (r, id) => {
    const [x, y, w, h] = rooms[r];
    return {id, x: x + 3, y: y + 3, w: Math.max(2, w - 6), h: Math.max(2, h - 6)};
  };
  return Object.freeze({
    ...def, classification: "ori", revision: 3,
    start: point(...start), exit: point(...exit), terminal: point(...terminal),
    caches, vents, tunnels, scaffolds, rails, hatch: node("hull_service_hatch", exit), freight,
    // Readable original environmental gameplay zones; no exact film location is asserted.
    flood: def.flood ?? [innerZone(2, "runoff")],
    coolant: def.coolant ?? [innerZone(3, "coolant")],
    heat: def.heat ?? [innerZone(5, "heat")],
    anchors: [...centres, ...scaffolds.map(p => [Math.floor(p.x / TILE), Math.floor(p.y / TILE)])],
    // The generator validates each chosen combination against the real radius-17 graph.
    barricades: rooms.flatMap(([x, y, w, h]) => [[x + 3, y + 3], [x + w - 5, y + h - 5]]),
    props: def.props ?? []
  });
}

export const FILM_LAYOUTS = Object.freeze({
  mission_survival_f79: site({
    id: "nostromo_spine", title: "Nostromo · ponts et coursives", source: "F79", classification: "ori",
    // Long service spine with three upper compartments and two engineering/escape bays.
    rooms: [[3,15,12,12], [44,3,14,10], [23,3,14,10], [19,28,17,12], [47,28,14,12], [3,3,14,9]],
    corridors: [[7,18,49,5], [8,10,5,12], [28,11,5,19], [49,11,5,19], [31,33,19,4], [13,6,36,4]],
    doors: [{id:"hangar_bulkhead",x:18,y:18,w:1,h:5}, {id:"operations_bulkhead",x:49,y:25,w:5,h:1}],
    flood: [], props: [["console",50,6], ["reactor",26,35], ["pod",7,6], ["pipes",7,24]],
    modules: {
      f79_cuisine: module("CUISINE", [16,13,9,5], [], "table", {nest:true}),
      f79_mother: module("MÈRE (MU-TH-UR)", [38,13,10,5], [], "console", {loop:true}),
      f79_conduits: module("CONDUITS", null, [[12,25,10,5]], null, {loop:true,vent:[17,27]}),
      f79_moteurs: module("RÉACTEURS", [37,28,8,12], [[35,33,12,4]], "reactor", {nest:true,loop:true}),
      f79_hypersommeil: module("HYPERSOMMEIL", [18,2,4,11], [], "pod"),
      f79_sas: module("SAS", [55,14,7,10], [[53,18,6,5]], "light", {loop:true})
    }
  }),
  mission_survival_f92: site({
    id: "fiorina_foundry_ring", title: "Fiorina 161 · anneau de fonderie", source: "F92", classification: "ori",
    // Large furnace hall enclosed by the cells/loading ring, with a north stores branch.
    rooms: [[3,3,14,9], [47,3,14,9], [3,31,14,10], [24,2,16,8], [47,31,14,10], [23,13,18,18]],
    corridors: [[9,10,5,24], [12,7,40,5], [50,10,5,25], [12,34,40,5], [13,19,38,5], [29,7,5,8], [29,29,5,8]],
    doors: [{id:"hangar_bulkhead",x:18,y:19,w:1,h:5}, {id:"operations_bulkhead",x:44,y:19,w:1,h:5}],
    coolant: [], props: [["furnace",31,22], ["cell",7,35], ["barrel",54,36]],
    modules: {
      f92_fonderie: module("FONDERIE", [23,36,18,6], [], "lead", {nest:true,loop:true}),
      f92_refectoire: module("CANTINE", [2,16,8,12], [], "table"),
      f92_cellules: module("CELLULES", [17,25,7,13], [[13,32,10,4]], "cell", {nest:true,loop:true}),
      f92_chapelle: module("CHAPELLE", [17,2,7,10], [], "light"),
      f92_tunnels: module("TUNNELS", null, [[40,25,10,13]], null, {loop:true,vent:[44,29]}),
      f92_conduit_plomb: module("CONDUIT", [54,16,8,12], [], "pipes", {loop:true})
    }
  }),
  mission_survival_f97: site({
    id: "auriga_laboratory_wings", title: "Auriga · ailes et puits de laboratoire", source: "F97", classification: "ori",
    // Laboratory at the centre, staggered wings, and a lower Betty cross-deck.
    rooms: [[3,30,18,11], [44,3,17,10], [3,3,17,10], [24,16,16,12], [44,30,17,11], [3,17,14,9]],
    corridors: [[10,10,5,25], [12,7,38,5], [48,10,5,25], [14,19,37,5], [16,34,34,5], [29,10,5,26]],
    doors: [{id:"hangar_bulkhead",x:24,y:34,w:1,h:5}, {id:"operations_bulkhead",x:48,y:26,w:5,h:1}],
    props: [["tank",29,20], ["tank",35,20], ["console",53,7], ["light",55,35]],
    modules: {
      f97_clonage: module("SALLE DES CLONES", [21,2,19,7], [], "tank", {nest:true,loop:true}),
      f97_cuisine: module("CUISINE INONDÉE", [18,24,8,8], [[13,26,11,4]], "water", {loop:true}),
      f97_gymnase: module("GYMNASE", [54,15,8,12], [[51,19,6,5]], "hoop"),
      f97_confinement: module("CONFINEMENT", [35,29,8,12], [], "cell", {nest:true,loop:true}),
      f97_puits: module("PUITS", null, [[17,12,10,8]], null, {loop:true,vent:[21,16]}),
      f97_quai_betty: module("QUAI DE LA BETTY", [23,37,11,5], [], "light", {loop:true})
    }
  }),
  mission_survival_p12: site({
    id: "lv223_radial_dome", title: "LV-223 · dôme et chambres radiales", source: "P12", classification: "ori",
    // Broad central amphitheatre with four radial approaches and two exterior bays.
    rooms: [[3,29,14,12], [21,12,22,20], [47,29,14,12], [3,12,14,12], [23,2,18,7], [47,12,14,12]],
    corridors: [[12,17,40,5], [29,7,5,32], [12,34,40,5], [10,7,5,10], [12,7,20,4], [49,7,5,10], [32,7,20,4], [8,21,5,11], [50,21,5,11]],
    doors: [{id:"hangar_bulkhead",x:18,y:17,w:1,h:5}, {id:"operations_bulkhead",x:44,y:17,w:1,h:5}],
    flood: [], coolant: [], props: [["head",31,19], ["urn",26,23], ["urn",37,23], ["light",10,35]],
    modules: {
      p12_ampoules: module("CHAMBRE DES AMPOULES", [2,2,13,8], [], "urn", {nest:true}),
      p12_tete: module("SALLE DE LA TÊTE", [47,2,14,8], [], "head"),
      p12_galeries: module("GALERIES", null, [[14,25,10,10]], null, {loop:true,vent:[18,29]}),
      p12_cartographie: module("ORRERY", [41,25,10,10], [], "orrery", {nest:true,loop:true}),
      p12_couloir: module("COULOIR DES PILOTES", null, [[15,9,9,7]], null, {loop:true,vent:[18,12]}),
      p12_puits: module("PUITS", [25,38,14,4], [], "steam", {loop:true})
    }
  }),
  mission_survival_c17: site({
    id: "planet4_citadel_courts", title: "Planète 4 · place, champs et citadelle", source: "C17", classification: "ori",
    // Wide open plaza, western field, northern citadel and an eastern workshop route.
    rooms: [[2,17,15,20], [19,2,26,8], [19,12,26,21], [47,4,14,11], [47,29,14,12], [22,35,20,7]],
    corridors: [[13,21,38,5], [29,8,5,29], [40,7,12,5], [49,12,5,20], [39,34,13,5]],
    doors: [{id:"hangar_bulkhead",x:18,y:21,w:1,h:5}, {id:"operations_bulkhead",x:49,y:25,w:5,h:1}],
    flood: [], coolant: [], props: [["wheat",7,26], ["wheat",12,31], ["statue",26,18], ["statue",38,27], ["table",53,9]],
    modules: {
      c17_champ: module("CHAMP DE BLÉ", [2,3,14,11], [[7,12,5,7]], "wheat", {nest:true}),
      c17_necropole: module("NÉCROPOLE", [3,38,17,4], [[12,34,5,6]], "urn", {nest:true,loop:true}),
      c17_atelier_david: module("ATELIER DE DAVID", [55,16,7,11], [[51,20,8,5]], "table"),
      c17_vaisseau: module("VAISSEAU DES INGÉNIEURS", [17,3,4,13], [], "head", {loop:true}),
      c17_place: module("PLACE DES MORTS", [42,15,7,15], [], "statue", {loop:true}),
      c17_sentier: module("SENTIER", null, [[13,33,14,7]], null, {loop:true,vent:[18,36]})
    }
  }),
  mission_survival_f24: site({
    id: "renaissance_twin_station", title: "Renaissance · deux ailes et jonction centrale", source: "F24", classification: "ori",
    // Two full station wings joined by the broad midline and top/bottom service links.
    rooms: [[3,27,22,14], [27,2,10,10], [3,4,22,14], [39,4,22,14], [27,32,10,10], [39,27,22,14]],
    corridors: [[11,14,5,17], [47,14,5,17], [12,19,40,6], [21,7,23,4], [22,35,21,4], [29,10,5,25]],
    doors: [{id:"hangar_bulkhead",x:25,y:19,w:1,h:6}, {id:"operations_bulkhead",x:37,y:19,w:1,h:6}],
    heat: [], props: [["pod",8,9], ["pod",16,9], ["tank",47,10], ["tank",54,10], ["console",32,7], ["light",32,37]],
    modules: {
      f24_cryo: module("DÉPÔT CRYOGÉNIQUE", [2,19,10,6], [], "pod", {nest:true}),
      f24_gravite: module("SALLE DE GRAVITÉ", [53,19,9,6], [[49,20,7,4]], "light", {loop:true}),
      f24_corbelan: module("SOUTE DU CORBELAN", [17,19,10,8], [], "barrel", {loop:true}),
      f24_romulus: module("LABORATOIRE ROMULUS", [35,13,10,8], [], "tank", {nest:true,loop:true}),
      f24_couloir_acide: module("COULOIR", null, [[21,11,8,9]], null, {loop:true,vent:[25,15]}),
      f24_conduit_remus: module("CONDUIT REMUS", null, [[35,25,10,10]], null, {loop:true,vent:[39,29]})
    }
  })
});

export const filmLayoutFor = (missionId, sector) => sector?.revision === 3 ? FILM_LAYOUTS[missionId] ?? null : null;

export function filmLayoutGrid(layout) {
  const grid = new Uint8Array(COLS * ROWS);
  for (const [x, y, w, h] of [...layout.rooms, ...layout.corridors])
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j * COLS + i] = 1;
  for (const {x, y, w, h} of layout.freight)
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j * COLS + i] = 0;
  return grid;
}
