import test from "node:test";
import assert from "node:assert/strict";
import {FILM_CREATURES, filmCreatureForType, filmCreatureForWorld, filmCreaturePose, sampleFilmCreature, drawFilmCreature} from "./film-creatures.mjs";

test("film creatures: identities are specific to world and type; no substitution for other castes", () => {
  for (const [id, def] of Object.entries(FILM_CREATURES)) {
    assert.equal(filmCreatureForWorld(def.world, "warrior"), id);
    assert.equal(filmCreatureForWorld(def.world, "hugger"), null);
    if (def.type) assert.equal(filmCreatureForType(def.type), id);
  }
  assert.equal(filmCreatureForWorld("hadley", "warrior"), null);
  assert.equal(filmCreatureForType("fr_fte_runner"), null);
  assert.equal(filmCreatureForType("fr_resurrection_warrior"), null);
  assert.equal(filmCreatureForType("ori_pressure_hunter"), null);
  assert.equal(filmCreatureForType(null), null);
});

test("film creatures: stride follows displacement, freezes on pause and idles against a wall", () => {
  const body = {x: 1, y: 1, heading: 0}, initial = JSON.stringify(body);
  assert.deepEqual(sampleFilmCreature(body, 0, 4), {moving:false,stride:0});
  assert.equal(JSON.stringify(body), initial, "rendering does not add fields to saved actors");
  body.x += .48;
  const moved = sampleFilmCreature(body, 1, 4);
  assert.ok(moved.moving);
  assert.equal(moved.stride, 1);
  assert.deepEqual(sampleFilmCreature(body, 1, 4), moved, "repaint same tick does not advance animation");
  assert.equal(sampleFilmCreature(body, 2, 4).moving, false, "no foot sliding against a wall");
  body.x += 50;
  assert.equal(sampleFilmCreature(body, 3, 4).moving, false, "teleport does not run skipped frames");
  assert.equal(filmCreaturePose(false, 2), "alert");
  assert.equal(filmCreaturePose(true, 2), "stalk_b");
  assert.equal(filmCreaturePose(true, 2, true), "alert");
});

test("film creatures: pivot, mirroring, reduced motion and unavailable textures", () => {
  const frames = Object.fromEntries(["alert","stalk_a","passing","stalk_b"].map(id=>[id,{complete:true,naturalWidth:768,id}]));
  const calls = [], ctx = {save(){},restore(){},translate(...v){calls.push(["at",...v]);},scale(...v){calls.push(["scale",...v]);},drawImage(...v){calls.push(["draw",...v]);}};
  const body = {x: 2,y: 3,heading:Math.PI};
  assert.ok(drawFilmCreature(ctx,body,0,frames,"runner",{width:4,pose:"stalk_b"}));
  assert.deepEqual(calls,[["at",2,3],["scale",-1,1],["draw",frames.stalk_b,-1.44,-2.96,4,4]]);
  frames.stalk_b.complete=false;
  drawFilmCreature(ctx,body,1,frames,"runner",{width:4,pose:"stalk_b"});
  assert.equal(calls.at(-1)[1],frames.alert);
  frames.alert.naturalWidth=0;
  assert.equal(drawFilmCreature(ctx,body,2,frames,"runner",{pose:"stalk_b"}),false);
  assert.equal(drawFilmCreature(ctx,body,2,frames,"unknown"),false);
});

test("procedural fallback keeps finite limbs and tails for expedition actors without an id", async () => {
  const {drawFranchiseEnemy}=await import("./franchise-art.mjs");
  const methods=[];
  const ctx=new Proxy({}, {get(target,key){return target[key]??((...args)=>{
    for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key+" received "+n);
    methods.push(key);
  });}});
  for(const type of ["fr_runner","fr_big_chap","fr_protomorph"]){
    const body={type,x:4,y:3,r:.55},before=JSON.stringify(body);
    assert.ok(drawFranchiseEnemy(ctx,body,{x:6,y:3},50));
    assert.equal(JSON.stringify(body),before);
  }
  assert.ok(methods.includes("lineTo"));
});

test("painted franchise bodies retain attack telegraphs above their sprites", async () => {
  const {drawFranchiseEnemy}=await import("./franchise-art.mjs");
  const calls=[],ctx=new Proxy({}, {get(target,key){return target[key]??((...args)=>calls.push([key,...args]));}});
  const frames={alert:{complete:true,naturalWidth:768}};
  const enemy={id:1,type:"fr_runner",x:40,y:30,r:10,rWindup:10,rAngle:0,rTicks:0,archetype:"charger"};
  const before=JSON.stringify(enemy);
  assert.ok(drawFranchiseEnemy(ctx,enemy,{x:60,y:30},20,{frames}));
  const sprite=calls.findIndex(c=>c[0]==="drawImage"),warning=calls.findIndex(c=>c[0]==="setLineDash");
  assert.ok(sprite>=0 && warning>sprite,"telegraph must remain visible over artwork");
  assert.equal(JSON.stringify(enemy),before);
});
