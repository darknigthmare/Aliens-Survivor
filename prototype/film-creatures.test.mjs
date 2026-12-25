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

test('film creatures: borrowed motion samples allocate once per actor and reset after rewind, long cull or unit change',async()=>{
  const {resetFilmCreatureMotion}=await import('./film-creatures.mjs');
  const body={x:0,y:0},initial=JSON.stringify(body),sample=sampleFilmCreature(body,10,4);
  assert.deepEqual(sample,{moving:false,stride:0});
  body.x=.48;const same=sampleFilmCreature(body,11,4);
  assert.equal(same,sample,'same borrowed object on every repaint');assert.equal(same.stride,1);
  const stride=same.stride;
  body.x=1;sampleFilmCreature(body,11,4);assert.equal(sample.stride,stride,'same tick freezes the pose even during duplicate rendering');
  assert.equal(Object.keys(body).sort().join(),'x,y');
  assert.equal(initial,'{"x":0,"y":0}');
  assert.deepEqual(sampleFilmCreature(body,9,4),{moving:false,stride:0},'older save tick resets cosmetic cache');
  body.x+=.1;assert.deepEqual(sampleFilmCreature(body,40,4),{moving:false,stride:0},'off-screen omission does not play an old stride');
  body.x+=.48;assert.equal(sampleFilmCreature(body,41,4).moving,true);
  assert.deepEqual(sampleFilmCreature(body,41,8),{moving:false,stride:0},'switching preview scale or world units resets phase');
  body.x+=50;assert.deepEqual(sampleFilmCreature(body,42,8),{moving:false,stride:0});
  assert.ok(resetFilmCreatureMotion(body));
  const fresh=sampleFilmCreature(body,42,8);assert.notEqual(fresh,sample);assert.deepEqual(fresh,{moving:false,stride:0});
  assert.deepEqual(sampleFilmCreature(structuredClone(body),42,8),fresh,'restored actor starts idle without saved render fields');
});

test('film creatures: travelled stride agrees at 30 and 60fps, idle walls do not advance it',()=>{
  const fast={x:0,y:0},slow={x:0,y:0};sampleFilmCreature(fast,0,4);sampleFilmCreature(slow,0,4);
  for(let tick=1;tick<=12;tick++){
    fast.x+=.12;const a=sampleFilmCreature(fast,tick,4);
    if(tick%2===0){slow.x=fast.x;const b=sampleFilmCreature(slow,tick,4);assert.ok(Math.abs(a.stride-b.stride)<1e-12);assert.equal(a.moving,b.moving);
      assert.equal(filmCreaturePose(a.moving,a.stride,false,'protomorph'),filmCreaturePose(b.moving,b.stride,false,'protomorph'));}
  }
  const stopped=sampleFilmCreature(fast,13,4),stride=stopped.stride;
  assert.equal(stopped.moving,false);assert.equal(filmCreaturePose(stopped.moving,stride,false,'runner'),'alert');
  for(let tick=14;tick<=20;tick++)assert.equal(sampleFilmCreature(fast,tick,4).stride,stride);
});

test('film creatures: loading a late image never reorders the declared cycle or introduces excluded draft poses',async()=>{
  const {FILM_CREATURE_MOTION}=await import('./film-creatures.mjs');
  const frames=Object.fromEntries(['alert','stalk_a','passing','stalk_b'].map(id=>[id,{complete:true,naturalWidth:768,id}]));
  frames.passing.complete=false;
  const chosen=[],ctx={save(){},restore(){},translate(){},scale(){},drawImage(frame){chosen.push(frame.id);}};
  const body={x:0,y:0};drawFilmCreature(ctx,body,0,frames,'protomorph',{width:4});
  body.x+=.48;drawFilmCreature(ctx,body,1,frames,'protomorph',{width:4});assert.equal(chosen.at(-1),'alert','missing passing falls back in place');
  frames.passing.complete=true;
  body.x+=.48;drawFilmCreature(ctx,body,2,frames,'protomorph',{width:4});assert.equal(chosen.at(-1),'stalk_a');
  for(let tick=3;tick<=12;tick++){body.x+=.48;drawFilmCreature(ctx,body,tick,frames,'protomorph',{width:4});}
  assert.equal(chosen.includes('stalk_b'),false);
  assert.ok(chosen.includes('passing'));
  assert.deepEqual(FILM_CREATURE_MOTION.protomorph.excluded,['stalk_b']);
  assert.deepEqual(FILM_CREATURE_MOTION.stompy.excluded,['stalk_b']);
  drawFilmCreature(ctx,body,12,frames,'protomorph',{width:4,pose:'stalk_b'});assert.equal(chosen.at(-1),'stalk_b','original PNG remains inspectable explicitly');
  for(const [id,expected] of [['runner',['stalk_a','passing','stalk_b']],['stompy',['alert','passing','stalk_a']]]){
    const poses=new Set(Array.from({length:16},(_,stride)=>filmCreaturePose(true,stride,false,id)));
    assert.deepEqual(poses,new Set(expected));
  }
});

test('film creatures: per-pose Protomorph foot estimates land on the same actor point, including fallback and mirror',async()=>{
  const {FILM_CREATURE_MOTION,filmCreaturePivot}=await import('./film-creatures.mjs');
  const {readFileSync}=await import('node:fs');
  const manifest=JSON.parse(readFileSync(new URL('../data/protomorph-art.v128.json',import.meta.url),'utf8'));
  const frames=Object.fromEntries(['alert','stalk_a','passing','stalk_b'].map(id=>[id,{complete:true,naturalWidth:768,id}]));
  const calls=[],mirrors=[],ctx={save(){},restore(){},translate(){},scale(...args){mirrors.push(args);},drawImage(...args){calls.push(args);}};
  const width=250,body={x:30,y:20,heading:Math.PI};
  for(const [pose,pivot] of Object.entries(FILM_CREATURE_MOTION.protomorph.pivots)){
    assert.deepEqual(pivot,manifest.sprites.find(sprite=>sprite.pose===pose).estimatedPivotXY,'renderer uses the recorded estimate, not the common initial pivot');
    assert.ok(Object.isFrozen(pivot));
    drawFilmCreature(ctx,body,0,frames,'protomorph',{width,pose});
    const [frame,left,top]=calls.at(-1);assert.equal(frame,frames[pose]);
    assert.ok(Math.abs(left+width*pivot[0])<1e-10);assert.ok(Math.abs(top+width*pivot[1])<1e-10);
    assert.deepEqual(mirrors.at(-1),[-1,1]);
  }
  frames.stalk_b.complete=false;drawFilmCreature(ctx,body,1,frames,'protomorph',{width,pose:'stalk_b'});
  const fallback=calls.at(-1),pivot=filmCreaturePivot('protomorph','alert');
  assert.equal(fallback[0],frames.alert);assert.equal(fallback[1],-width*pivot[0]);assert.equal(fallback[2],-width*pivot[1]);
  assert.deepEqual(filmCreaturePivot('unknown','alert'),[.5,.68]);
  assert.equal(drawFilmCreature(ctx,body,2,frames,'runner',{width:0}),false);
  assert.equal(drawFilmCreature(ctx,body,2,frames,'runner',{width:NaN}),false);
});

test('film creatures: reduced motion holds the alert at one pivot while the hidden distance phase stays coherent',()=>{
  const frames=Object.fromEntries(['alert','stalk_a','passing','stalk_b'].map(id=>[id,{complete:true,naturalWidth:768,id}]));
  const poses=[],ctx={save(){},restore(){},translate(){},scale(){},drawImage(image){poses.push(image.id);}};
  const body={x:0,y:0};drawFilmCreature(ctx,body,0,frames,'runner',{width:4,reduced:true});
  for(let tick=1;tick<6;tick++){body.x+=.48;drawFilmCreature(ctx,body,tick,frames,'runner',{width:4,reduced:true});}
  assert.deepEqual(new Set(poses),new Set(['alert']));
  drawFilmCreature(ctx,body,5,frames,'runner',{width:4});assert.equal(poses.at(-1),'passing','toggle at same tick reveals the sampled distance phase');
});

test('film creature loader: twelve existing PNGs cached once, no requests for missing or rejected images',async()=>{
  const previous=globalThis.Image,requests=[];
  globalThis.Image=class {set src(value){requests.push(String(value));}};
  try {
    const {loadFilmCreature}=await import('./film-creature-loader.mjs?cache-test-v145');
    const runner=loadFilmCreature('runner'),proto=loadFilmCreature('protomorph'),stompy=loadFilmCreature('stompy');
    assert.deepEqual(Object.keys(runner),['alert','stalk_a','passing','stalk_b']);assert.equal(Object.keys(proto).length,4);assert.deepEqual(Object.keys(stompy),['alert','stalk_a','passing','stalk_b']);
    assert.equal(loadFilmCreature('runner'),runner);assert.equal(loadFilmCreature('protomorph'),proto);assert.equal(loadFilmCreature('stompy'),stompy);
    assert.equal(loadFilmCreature('big_chap'),null);assert.equal(loadFilmCreature('unknown'),null);
    assert.equal(requests.length,12);assert.equal(new Set(requests).size,12);
    assert.equal(requests.some(url=>url.includes('big_chap')),false);
    assert.equal(requests.some(url=>url.includes('xeno_runner/alien3_1992/passing')),true);
    assert.equal(requests.some(url=>url.includes('xeno_stompy/isolation_2014/passing')),true);
  } finally {if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;}
});
