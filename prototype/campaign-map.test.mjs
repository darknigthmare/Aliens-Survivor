import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {MISSION_DEFS} from "./core.mjs";
import {META_MISSIONS} from "./meta.mjs";

const read = name => readFileSync(new URL("./" + name, import.meta.url), "utf8");

// BL-COH-06b: a chosen sector launches the matching Survie, Operation or Hunt.
test("every campaign-map entry launches an existing Survie, Operation or Hunt contract", () => {
  const html = read("accueil.html");
  const campaign = html.slice(html.indexOf('id="campaign"'), html.indexOf("</ul>", html.indexOf('id="campaign"')));
  const contracts = [...campaign.matchAll(/href="\.\/index\.html\?contrat=([a-z0-9_]+)"/g)].map(m => m[1]);
  assert.ok(contracts.length >= 4);
  for (const id of contracts) assert.ok(Object.hasOwn(MISSION_DEFS, id), id);
  assert.ok(contracts.includes("mission_survival") && contracts.includes("mission_queen_operation"));
  const index = read("index.html");
  for (const id of contracts) {
    const group = index.slice(0, index.indexOf(`value="${id}"`)).lastIndexOf("<optgroup label=");
    assert.match(index.slice(group, group + 40), /Survie|Opérations|Chasse/, id + " is a ranked mode");
  }
});

// BL-COH-06c: free exploration is a labelled bonus that gives neither XP nor credits.
test("free exploration is labelled as a bonus outside the ranked modes and pays nothing", () => {
  assert.match(read("expedition.html"), /Exploration libre · mode bonus · ni XP ni crédits/);
  assert.match(read("accueil.html"), /Exploration libre · mode bonus/);
  for (const id of META_MISSIONS) assert.ok(id.startsWith("mission_"));
  for (const file of ["world-engine.mjs", "world-view.mjs"]) {
    const src = read(file);
    assert.ok(!/xpNeeded|settleRun|levelTools|\.xp\s*\+=/.test(src), file + " has no build or credits");
  }
  assert.ok(!/expedition\.html/.test(read("index.html").match(/<select id="mission">[\s\S]*?<\/select>/)[0]));
});

// v1.24 (BL-COH-06a): the open-world horde is listed on the campaign map, outside the bonus exploration.
test("the open-world survival expedition is a campaign entry with its own world id", async () => {
  const html = read("accueil.html");
  const campaign = html.slice(html.indexOf('id="campaign"'), html.indexOf("</ul>", html.indexOf('id="campaign"')));
  assert.match(campaign, /expedition\.html\?monde=hadley-horde/);
  const {hadleyHorde} = await import("./world-horde.mjs");
  assert.equal(hadleyHorde.id, "hadley-horde");
  assert.ok(hadleyHorde.horde);
});
