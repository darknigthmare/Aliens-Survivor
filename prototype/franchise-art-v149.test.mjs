import test from "node:test";
import assert from "node:assert/strict";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {ROSTER_BY_ID, ROSTER_TIMINGS} from "./franchise-roster.mjs";
import {loadIndividualSprite, individualSpriteForView, createProjectionIndex} from "./individual-sprites-v145.mjs";
import {INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {setContextProjection} from "./mission-projection.mjs";

const readyImages = t => {
  const previous = globalThis.Image;
  globalThis.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 512; this.naturalHeight = 512; }
  };
  t.after(() => { if (previous === undefined) delete globalThis.Image; else globalThis.Image = previous; });
};
const context = () => {
  const calls = [];
  const ctx = Object.fromEntries(["save","restore","translate","rotate","scale","drawImage","beginPath","ellipse","arc","moveTo","lineTo","stroke","fill","rect","closePath","setLineDash","fillRect","strokeRect"].map(name => [name, (...args) => calls.push([name,...args])]));
  // Keep the real renderers on their full-resolution image path in this test.
  ctx.getTransform = () => ({a:10,b:0,c:0,d:10,e:0,f:0});
  return {ctx,calls};
};
const enemy = (type, extra = {}) => ({...ROSTER_BY_ID[type],type,id:149,x:30,y:20,rWindup:0,rTicks:0,rReady:0,...extra});
const paint = (ctx, calls, actor, tick, options) => {
  calls.length = 0;
  const before = JSON.stringify(actor);
  assert.equal(drawFranchiseEnemy(ctx,actor,{x:actor.x+100,y:actor.y},tick,options),true);
  assert.equal(JSON.stringify(actor),before,"drawing cannot change combat or saved state");
  const draws = calls.filter(([op]) => op === "drawImage");
  // v1.71 : un second dessin n'est admis que comme fondu vers une autre pose de marche, jamais la pose statique.
  assert.ok(draws.length <= 2,"one body image, plus at most the in-between blend");
  if (draws.length === 2) assert.ok(draws[1][1] !== draws[0][1] && !/\/alert[/.]/.test(String(draws[1][1].src)),"the blend never lays a static pose over the cycle");
  return draws[0]?.[1];
};

test("the shipped topdown Spitter renderer keeps windup, release and four travel poses after its static preview loads", t => {
  readyImages(t);
  const {ctx,calls} = context();
  setContextProjection(ctx,"topdown");
  const preview = loadIndividualSprite("fr_fte_spitter");
  assert.ok(preview.image.complete && preview.image.naturalWidth > 0);
  assert.match(String(preview.image.src),/\/alert\/west_000\.png$/);
  const actor = enemy("fr_fte_spitter",{rWindup:18});
  assert.match(String(paint(ctx,calls,actor,500).src),/\/brace\/west_000\.png$/);
  actor.rWindup = 0; actor.rReady = 500 + ROSTER_TIMINGS.ranged.cooldown;
  assert.match(String(paint(ctx,calls,actor,503).src),/\/release\/west_000\.png$/);
  assert.match(String(paint(ctx,calls,actor,508).src),/\/alert\/west_000\.png$/);
  actor.rReady = 0;
  const travelled = [];
  for (let tick = 509; tick < 513; tick++) {
    actor.x += 8;
    travelled.push(String(paint(ctx,calls,actor,tick).src).match(/\/([^/]+)\/west_000\.png$/)[1]);
  }
  assert.deepEqual(travelled,["passing_a","contact_b","passing_b","contact_a"]);
  assert.match(String(paint(ctx,calls,actor,513).src),/\/alert\/west_000\.png$/);
});

test("the same priority preserves the Romulus swarm cycle without lending its anatomy to the Auriga Facehugger", t => {
  readyImages(t);
  const {ctx,calls} = context();
  setContextProjection(ctx,"topdown");
  assert.ok(loadIndividualSprite("fr_facehugger_swarm").image.complete);
  const actor = enemy("fr_facehugger_swarm");
  assert.match(String(paint(ctx,calls,actor,0).src),/\/romulus_2024\/feel\.png$/);
  actor.x += 4;
  assert.match(String(paint(ctx,calls,actor,1).src),/\/romulus_2024\/pass\.png$/);
  actor.x += 4;
  assert.match(String(paint(ctx,calls,actor,2).src),/\/romulus_2024\/step\.png$/);
  const auriga = enemy("fr_f97_facehugger");
  assert.match(String(paint(ctx,calls,auriga,2).src),/\/individual_v145\/fr_f97_facehugger\.png$/);
});

test("V149 missing oblique views keep their historical gap; later authored variants never borrow the overhead animation", t => {
  readyImages(t);
  const {ctx,calls} = context();
  setContextProjection(ctx,"three-quarter");
  const throughV149=createProjectionIndex(Object.assign({},...[145,146,147,148,149].map(version=>INDIVIDUAL_SPRITE_BATCHES[version])));
  for (const type of ["fr_fte_spitter","fr_facehugger_swarm"]) {
    assert.equal(throughV149(type,"three-quarter"),null,"the historical V149 snapshot remains unchanged");
    const current=individualSpriteForView(type,"three-quarter"),drawn=paint(ctx,calls,enemy(type,{rWindup:10}),500);
    if(current&&!current.displayOnly){
      assert.equal(type,"fr_facehugger_swarm","V152 only supplies the Romulus gap in this pair");
      assert.equal(current,INDIVIDUAL_SPRITE_BATCHES[152]?.fr_facehugger_swarm__three_quarter_east);
      assert.equal(current.path,"assets/enemies/individual_v152/fr_facehugger_swarm__three_quarter_east.png");
      assert.equal(drawn,loadIndividualSprite(current.id).image,"the authored V152 view uses its own PNG instead of the overhead animation");
    }
    else assert.equal(drawn,undefined,"missing view keeps the procedural body");
  }
  // A genuinely authored oblique image on another identity still uses its own file.
  const guardian = paint(ctx,calls,enemy("fr_dd_guardian"),500);
  assert.match(String(guardian.src),/\/fr_dd_guardian__three_quarter_east\.png$/);
  assert.equal(calls.some(([op]) => op === "rotate"),false);
});

test("explicit film-frame overrides retain their priority and their movement in either projection", t => {
  readyImages(t);
  const {ctx,calls} = context();
  const frames = Object.fromEntries(["alert","stalk_a","passing","stalk_b"].map(pose => [pose,{src:`explicit-${pose}`,complete:true,naturalWidth:512,naturalHeight:512}]));
  for (const projection of ["topdown","three-quarter"]) {
    setContextProjection(ctx,projection);
    const actor = enemy("fr_runner");
    const options = {creatureId:"runner",frames};
    assert.equal(paint(ctx,calls,actor,0,options),frames.alert);
    actor.x += actor.r * 7 * .13;
    assert.equal(paint(ctx,calls,actor,1,options),frames.passing);
  }
});
