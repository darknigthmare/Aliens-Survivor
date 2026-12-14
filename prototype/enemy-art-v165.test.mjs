import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {createIndividualSpriteLoader,createIndividualSpriteRenderer,individualSpriteForHeading,individualSpriteForView,
  loadIndividualSprite,drawIndividualResource} from "./individual-sprites-v145.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {ROSTER_BY_ID,FILM_SURVIVALS} from "./franchise-roster.mjs";
import {FACTION_SQUADS,FACTION_SQUAD_IDS,factionSquadFor,spawnFactionSquad} from "./archetypes-v142.mjs";
import {spriteMissionPresence} from "./individual-sprite-missions-v151.mjs";
import {groundScale,setContextProjection} from "./mission-projection.mjs";
import {create,addEnemy,fits,clearLine,step} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const CULTIST="fr_lethe_cultist",PMC="fr_wy_pmc",DARWIN="fr_dd_cultist",subjects=[CULTIST,PMC];
const east=id=>id+"__three_quarter",west=id=>id+"__three_quarter_west",dorsal=id=>id+"__topdown_revised";
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
const imageCalls=calls=>calls.filter(([op])=>op==="drawImage");
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
function surface(projection="three-quarter"){
  const calls=[],ctx=new Proxy({}, {get(target,key){return target[key]??(target[key]=(...args)=>{calls.push([key,...args]);});}});
  setContextProjection(ctx,projection);return {ctx,calls};
}
function installImages(t,ids){
  const old=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(old===undefined)delete globalThis.Image;else globalThis.Image=old;});
  return Object.fromEntries([...new Set(ids)].map(id=>{
    const resource=loadIndividualSprite(id);assert.ok(resource,id+" is delivered");
    resource.failed=false;Object.assign(resource.image,{complete:false,naturalWidth:0,naturalHeight:0});return [id,resource];
  }));
}
function ready(resource){
  const png=readFileSync(resource.entry.src);resource.failed=false;
  Object.assign(resource.image,{complete:true,naturalWidth:png.readUInt32BE(16),naturalHeight:png.readUInt32BE(20)});return resource;
}
function fixture(subject){
  const run=create(5,"weapon_m41a","mission_salvage");run.viewProjection="three-quarter";
  const definition=ROSTER_BY_ID[subject];
  const distance=[112,96,80,64,48,32].find(distance=>{const p={x:run.p.x-distance,y:run.p.y};return fits(run.grid,p.x,p.y,definition.r)&&clearLine(run.grid,p,run.p);});
  assert.ok(distance,"actor fixture stands on the real walkable seed-5 grid");
  const enemy=addEnemy(run,subject,run.p.x-distance,run.p.y);assert.ok(enemy);return {run,enemy};
}

test("V165 Lethe and PMC select each authored flank at their real radius without mirroring or simulation writes",t=>{
  const resources=installImages(t,subjects.flatMap(id=>[id,dorsal(id),east(id),west(id)]));
  for(const subject of subjects){
    const {run,enemy}=fixture(subject),view=surface(),right={x:enemy.x+100,y:enemy.y},left={x:enemy.x-100,y:enemy.y};
    const eastArt=resources[east(subject)],westArt=resources[west(subject)],body=resources[dorsal(subject)];
    const expected=subject===CULTIST?{r:9,hp:30,speed:78,damage:7,archetype:"chaser"}:{r:10,hp:46,speed:66,damage:6,archetype:"ranged"};
    for(const [key,value]of Object.entries(expected))assert.equal(enemy[key],value,subject+" unchanged "+key);
    assert.equal(ROSTER_BY_ID[subject].source,subject===CULTIST?"G23":"G13");
    const paint=(target,drawn)=>{
      const before=serializeRun(run);view.calls.length=0;assert.equal(drawFranchiseEnemy(view.ctx,enemy,target,run.tick),true);
      assert.equal(serializeRun(run),before,"drawing preserves save and RNG");
      assert.equal(view.calls.filter(([op])=>op==="save").length,view.calls.filter(([op])=>op==="restore").length);
      const images=imageCalls(view.calls);assert.deepEqual(images.map(([,image])=>image),drawn?[drawn.image]:[]);
      assert.equal(view.calls.some(([op,x])=>op==="scale"&&x<0),false,"asymmetric costume details must not be mirrored");
      if(!drawn){assert.ok(view.calls.filter(([op])=>op==="fill").length>1,"visible tactical fallback beyond the shadow");return;}
      const e=drawn.entry,[,,x,y,w,h]=images[0];close(w,enemy.r*e.widthFactor);close(h,w*drawn.image.naturalHeight/drawn.image.naturalWidth);
      close(x,-w*e.anchor[0]);close(y,-h*e.anchor[1]);
      if(e.projection==="three-quarter"){
        assert.equal(view.calls.some(([op])=>op==="rotate"),false);
        const scale=view.calls.find(([op])=>op==="scale");assert.ok(scale);assert.equal(scale[1],1);close(scale[2]*groundScale("three-quarter"),1);
      }
    };
    ready(body);paint(right,null);paint(left,null);
    ready(eastArt);paint(right,eastArt);paint(left,null);
    ready(westArt);paint(left,westArt);
    eastArt.image.onerror();paint(right,null);paint(left,westArt);ready(eastArt);
    westArt.image.onerror();paint(left,null);paint(right,eastArt);ready(westArt);
    Object.assign(enemy,{rTicks:1,rAngle:Math.PI});paint(right,westArt);
    Object.assign(enemy,{rTicks:1,rAngle:0});paint(left,eastArt);
    enemy.rTicks=0;
    setContextProjection(view.ctx,"topdown");paint(left,body);
    assert.ok(view.calls.some(([op,angle])=>op==="rotate"&&Math.abs(angle-Math.PI)<1e-8),"dorsal remains a rotatable overhead pose");
  }
});

test("V165 revised dorsals are additive defaults with loading fallback and directly inspectable V145 originals",t=>{
  const resources=installImages(t,subjects.flatMap(subject=>[subject,dorsal(subject),east(subject),west(subject)]));
  for(const subject of subjects){
    const legacy=ready(resources[subject]),replacement=resources[dorsal(subject)];
    assert.equal(legacy.entry.id,subject);assert.equal(replacement.entry.supersedesView,subject);
    assert.equal(individualSpriteForView(subject,"topdown"),replacement.entry);
    const {run,enemy}=fixture(subject),view=surface("topdown");
    const paint=expected=>{
      view.calls.length=0;drawFranchiseEnemy(view.ctx,enemy,run.p,run.tick);
      assert.deepEqual(imageCalls(view.calls).map(([,image])=>image),expected?[expected.image]:[]);
    };
    paint(null);ready(replacement);paint(replacement);replacement.image.onerror();paint(null);
    view.calls.length=0;assert.equal(drawIndividualResource(view.ctx,legacy,{x:enemy.x,y:enemy.y,radius:enemy.r,heading:Math.PI}),true);
    assert.deepEqual(imageCalls(view.calls).map(([,image])=>image),[legacy.image],"historical view remains directly inspectable");
    assert.equal(individualSpriteForView(subject,"topdown"),replacement.entry,"inspection cannot change the active view");
  }
});

test("V165 Lethe art does not propagate through the historical shared path to the ranged Darwin Era cultist",t=>{
  const resources=installImages(t,[DARWIN,CULTIST,dorsal(CULTIST),east(CULTIST),west(CULTIST)]);
  for(const resource of Object.values(resources))ready(resource);
  assert.equal(INDIVIDUAL_SPRITES[CULTIST].reuseOf,DARWIN);
  assert.equal(INDIVIDUAL_SPRITES[CULTIST].path,INDIVIDUAL_SPRITES[DARWIN].path);
  assert.equal(sha(readFileSync(resources[DARWIN].entry.src)),"ae33d3d6ad6b4c1ba9b6d1481d18fa603e0f4d9b29526c9ab276ab92a1105c07","shared V145 pixels were not overwritten");
  assert.equal(ROSTER_BY_ID[CULTIST].archetype,"chaser");
  assert.equal(ROSTER_BY_ID[DARWIN].archetype,"ranged");assert.equal(ROSTER_BY_ID[DARWIN].shot,"kinetic");
  assert.equal(individualSpriteForView(DARWIN,"topdown"),INDIVIDUAL_SPRITES[DARWIN]);
  assert.equal(individualSpriteForView(DARWIN,"three-quarter"),null);
  const {run,enemy}=fixture(DARWIN),view=surface();
  for(const heading of [0,Math.PI]){
    assert.equal(individualSpriteForHeading(DARWIN,"three-quarter",heading),null);
    view.calls.length=0;drawFranchiseEnemy(view.ctx,enemy,{x:enemy.x+100*Math.cos(heading),y:enemy.y},run.tick);
    assert.deepEqual(imageCalls(view.calls),[],"ranged alias does not borrow the contact costume's flank");
  }
  setContextProjection(view.ctx,"topdown");view.calls.length=0;drawFranchiseEnemy(view.ctx,enemy,run.p,run.tick);
  assert.deepEqual(imageCalls(view.calls).map(([,image])=>image),[resources[DARWIN].image]);
});

test("V165 absent or invalid flank fixtures use fallback rather than a ready opposite view",()=>{
  for(const subject of subjects){
    const body=INDIVIDUAL_SPRITES[dorsal(subject)],right=INDIVIDUAL_SPRITES[east(subject)],left=INDIVIDUAL_SPRITES[west(subject)];
    assert.ok(body&&right&&left);
    for(const [reason,override]of [["missing",null],["inspection",{displayOnly:true}],["wrong direction contract",{runtimeUse:"inspection_only"}],
      ["invalid anchor",{anchor:[NaN,.9]}],["nonpositive width",{widthFactor:0}]]){
      const registry={[body.id]:body,[right.id]:right,...(override===null?{}:{[left.id]:{...left,...override}})};
      const load=createIndividualSpriteLoader(registry,()=>({complete:true,naturalWidth:1000,naturalHeight:1400}));
      const draw=createIndividualSpriteRenderer(registry,load),view=surface();
      assert.equal(draw(view.ctx,subject,{radius:ROSTER_BY_ID[subject].r,heading:Math.PI}),false,reason);
      assert.deepEqual(imageCalls(view.calls),[],reason+" cannot borrow the east image");
      assert.equal(draw(view.ctx,subject,{radius:ROSTER_BY_ID[subject].r,heading:0}),true,"east remains independently available");
      assert.equal(imageCalls(view.calls).length,1);
    }
  }
});

test("V165 dormant image loaders hydrate without inventing directions or writing gameplay state",()=>{
  for(const subject of subjects){
    const entry=INDIVIDUAL_SPRITES[east(subject)];assert.ok(entry);let hydrated=false;
    const registry={[entry.id]:entry},load=createIndividualSpriteLoader(registry,()=>hydrated?{complete:true,naturalWidth:1024,naturalHeight:1536}:null);
    const draw=createIndividualSpriteRenderer(registry,load),view=surface(),radius=ROSTER_BY_ID[subject].r;
    assert.equal(draw(view.ctx,subject,{radius,heading:0}),false);assert.equal(imageCalls(view.calls).length,0);
    hydrated=true;assert.equal(draw(view.ctx,subject,{radius,heading:0}),true);assert.equal(imageCalls(view.calls).length,1);
    assert.equal(draw(view.ctx,subject,{radius,heading:Math.PI}),false,"hydration cannot invent the absent west fixture");
  }
});

test("V165 render cadence leaves the real Archives simulation and RNG identical",t=>{
  const resources=installImages(t,subjects.flatMap(id=>[dorsal(id),east(id),west(id)]));
  for(const resource of Object.values(resources))ready(resource);
  for(const subject of subjects){
    const a=fixture(subject).run,b=restoreRun(serializeRun(a)),view=surface();
    for(let i=0;i<90;i++){
      for(const enemy of a.enemies)drawFranchiseEnemy(view.ctx,enemy,a.p,a.tick);
      view.calls.length=0;step(a);step(b);
    }
    assert.equal(a.rng,b.rng);assert.equal(serializeRun(a),serializeRun(b),subject+" 90 ticks with/without rendering");
  }
});

test("V165 preserves existing faction squad membership, Archives routes, source identities and save format",()=>{
  for(const [subject,squadId,source]of [[CULTIST,"secte_lethe","G23"],[PMC,"wy_pmc","G13"]]){
    const roll=(FACTION_SQUAD_IDS.indexOf(squadId)+.5)/FACTION_SQUAD_IDS.length;
    assert.equal(factionSquadFor("mission_salvage",roll,.8),squadId);
    assert.equal(factionSquadFor("mission_salvage",roll,.79999),null);
    assert.equal(factionSquadFor("mission_extract",roll,.9),null);
    const born=[];assert.equal(spawnFactionSquad(squadId,type=>{born.push(type);return {};},type=>{born.push(type);return true;}),3);
    assert.deepEqual(born,FACTION_SQUADS[squadId].members);assert.equal(born.filter(id=>id===subject).length,2);
    for(const id of [dorsal(subject),east(subject),west(subject)]){
      const e=INDIVIDUAL_SPRITES[id];assert.ok(e);assert.equal(e.category,"enemy");assert.equal(e.sourceWork,source);
      assert.equal(e.visualStatus,"GENERATED_REVIEW_PENDING");assert.equal(e.mirrorSafe,false);
      const presence=spriteMissionPresence(e);assert.equal(presence.artUse,"runtime_pose");
      assert.equal(presence.routes.length,1);const route=presence.routes[0];
      assert.equal(route.id,"mission_salvage");assert.equal(route.role,"faction_squad");assert.equal(route.from,45);
    }
    assert.ok(Object.values(FILM_SURVIVALS).every(m=>m.horde.every(row=>row.type!==subject)),"no fictional dedicated source-game mission route");
    const {run,enemy}=fixture(subject);Object.assign(enemy,{rTicks:1,rAngle:Math.PI});
    const saved=serializeRun(run),restored=restoreRun(saved);assert.ok(restored);assert.equal(serializeRun(restored),saved);assert.equal(restored.rng,run.rng);
    assert.deepEqual(restored.enemies[0],enemy);assert.equal(saved.includes("__three_quarter"),false);assert.equal(saved.includes("__topdown_revised"),false);
    assert.equal(individualSpriteForHeading(subject,restored.viewProjection,restored.enemies[0].rAngle),INDIVIDUAL_SPRITES[west(subject)]);
  }
});
