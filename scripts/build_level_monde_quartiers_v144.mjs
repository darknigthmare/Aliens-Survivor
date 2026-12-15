#!/usr/bin/env node
// Régénère, depuis le code, les parties calculées de data/level-monde-quartiers.v144.json : `worlds`,
// `values`, `source_values`, `grammars`. Les textes du registre (règles, limites, notes) ne sont pas touchés.
// Usage : node scripts/build_level_monde_quartiers_v144.mjs
import fs from "node:fs";
import {hadley} from "../prototype/world-hadley.mjs";
import {hadleyHorde} from "../prototype/world-horde.mjs";
import {otherWorlds} from "../prototype/world-sites.mjs";
import {APRES_WORLDS} from "../prototype/world-apres.mjs";
import {MONDE_QUARTIERS, GRAMMAIRES_MONDE, mondeQuartiersRegistre} from "../prototype/monde-quartiers-v144.mjs";

const url = new URL("../data/level-monde-quartiers.v144.json", import.meta.url);
const data = JSON.parse(fs.readFileSync(url, "utf8"));
const {source, sourceMoteur, status, visual, ...values} = MONDE_QUARTIERS;
data.source_values = source;
data.source_engine_values = sourceMoteur;
data.values = values;
data.grammars = GRAMMAIRES_MONDE;
data.worlds = mondeQuartiersRegistre([hadley, hadleyHorde, ...otherWorlds, ...APRES_WORLDS]);
fs.writeFileSync(url, JSON.stringify(data, null, 2) + "\n");
const portes = new Set(data.worlds.flatMap(w => w.zones.flatMap(z => z.doors.map(d => d.id))));
const conduites = new Set(data.worlds.flatMap(w => w.zones.flatMap(z => z.pipes.map(c => c.id))));
console.log(`level-monde-quartiers.v144.json : ${data.worlds.length} mondes, ${portes.size} portes, ${conduites.size} conduites`);
