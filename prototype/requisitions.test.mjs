import test from "node:test";
import assert from "node:assert/strict";
import {create,equipWeapon,WEAPON_DEFS} from "./core.mjs";
import {requisition} from "./requisitions.mjs";

test("chaque équipement a une réquisition qui décrit son emplacement ou son prochain rang",()=>{
  for (const id of Object.keys(WEAPON_DEFS)) {
    const other=id==="weapon_m56" ? "weapon_m41a" : "weapon_m56";
    const run=create(14,other);
    const offer=requisition(run,"equip:"+id);
    assert.equal(offer.picture,id.slice(7));
    assert.match(offer.detail,/2\/6 emplacements/);
    assert.doesNotMatch(offer.detail,/undefined/);
    assert.ok(equipWeapon(run,id));
    assert.match(requisition(run,"rank:"+id).detail,/1 → 2 \/ 8/);
    assert.doesNotMatch(requisition(run,"rank:"+id).detail,/undefined/);
    assert.match(requisition(run,"damage").detail,/1 → 2 \/ 8/);
  }
});

test("la fiche de niveau affiche les PV récupérables et le coût réel d’un passif",()=>{
  const run=create();
  run.p.hp=93;
  assert.match(requisition(run,"heal").detail,/7 PV · 93 → 100/);
  assert.match(requisition(run,"armor").detail,/0 → 1 \/ 5 · Emplacement 1\/6/);
  run.p.armor=1;
  assert.match(requisition(run,"armor").detail,/1 → 2 \/ 5$/);
  run.p.rank=8;run.p.cadence=3;
  const evolution=requisition(run,"evolve:weapon_m41a");
  assert.match(evolution.detail,/M41A 8\/8.*Cadence 3\/5/);
  assert.doesNotMatch(evolution.detail,/Passif|Emplacement 7\/6/);
});
