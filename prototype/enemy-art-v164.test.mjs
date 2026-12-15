import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {createIndividualSpriteLoader,createIndividualSpriteRenderer,individualSpriteForHeading,individualSpriteForView,
  loadIndividualSprite,drawIndividualResource} from "./individual-sprites-v145.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {ROSTER_BY_ID,ARCHIVE_ROSTER,archiveRosterType,FILM_SURVIVALS} from "./franchise-roster.mjs";
import {CASTE_ARCHIVE_LIGHT,casteArchiveType} from "./castes-v142.mjs";
import {spriteMissionPresence} from "./individual-sprite-missions-v151.mjs";
import {groundScale,setContextProjection} from "./mission-projection.mjs";
import {create,addEnemy,fits,clearLine,step} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const JOE="fr_joe_hazard",MARSHAL="fr_seegson_marshal",subjects=[JOE,MARSHAL];
const east=id=>id+"__three_quarter",west=id=>id+"__three_quarter_west",dorsal=id=>id===JOE?id+"__topdown_revised":id;
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
const imageCalls=calls=>calls.filter(([op])=>op==="drawImage");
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

test("V164 G14 enemies use each authored flank at their real radius without mirroring or simulation writes",t=>{
  const resources=installImages(t,subjects.flatMap(id=>[id,dorsal(id),east(id),west(id)]));
  for(const subject of subjects){
    const {run,enemy}=fixture(subject),view=surface(),right={x:enemy.x+100,y:enemy.y},left={x:enemy.x-100,y:enemy.y};
    const eastArt=resources[east(subject)],westArt=resources[west(subject)],body=resources[dorsal(subject)];
    const expected=subject===JOE?{r:11,hp:95,speed:54,damage:16,archetype:"brute"}:{r:10,hp:40,speed:60,damage:6,archetype:"ranged"};
    for(const [key,value]of Object.entries(expected))assert.equal(enemy[key],value,subject+" unchanged "+key);
    assert.equal(ROSTER_BY_ID[subject].source,"G14");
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

test("V164 corrected Joe dorsal is additive, is selected during loading, and keeps V145 inspectable",t=>{
  const resources=installImages(t,[JOE,dorsal(JOE),east(JOE),west(JOE)]),legacy=ready(resources[JOE]),replacement=resources[dorsal(JOE)];
  assert.equal(legacy.entry.id,JOE);assert.equal(replacement.entry.supersedesView,JOE);
  assert.equal(individualSpriteForView(JOE,"topdown"),replacement.entry);
  const {run,enemy}=fixture(JOE),view=surface("topdown");
  const paint=expected=>{
    view.calls.length=0;drawFranchiseEnemy(view.ctx,enemy,run.p,run.tick);
    assert.deepEqual(imageCalls(view.calls).map(([,image])=>image),expected?[expected.image]:[]);
  };
  paint(null);ready(replacement);paint(replacement);replacement.image.onerror();paint(null);
  view.calls.length=0;assert.equal(drawIndividualResource(view.ctx,legacy,{x:enemy.x,y:enemy.y,radius:enemy.r,heading:Math.PI}),true);
  assert.deepEqual(imageCalls(view.calls).map(([,image])=>image),[legacy.image],"historical view remains directly inspectable");
  assert.equal(individualSpriteForView(JOE,"topdown"),replacement.entry,"inspection cannot change the active view");
});

test("V164 absent or invalid flank fixtures use fallback rather than a ready opposite view",()=>{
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

test("V164 a dormant image loader can hydrate without changing direction or saving render state",()=>{
  const entry=INDIVIDUAL_SPRITES[east(JOE)];assert.ok(entry);
  let hydrated=false;
  const registry={[entry.id]:entry},load=createIndividualSpriteLoader(registry,()=>hydrated?{complete:true,naturalWidth:1024,naturalHeight:1536}:null);
  const draw=createIndividualSpriteRenderer(registry,load),view=surface();
  assert.equal(draw(view.ctx,JOE,{radius:11,heading:0}),false);assert.equal(imageCalls(view.calls).length,0);
  hydrated=true;assert.equal(draw(view.ctx,JOE,{radius:11,heading:0}),true);assert.equal(imageCalls(view.calls).length,1);
  assert.equal(draw(view.ctx,JOE,{radius:11,heading:Math.PI}),false,"hydration cannot invent the absent west fixture");
});

test("V164 render cadence leaves the real Archives simulation and RNG identical",t=>{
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

test("V164 keeps the real Archives pools, 300s/45s routes, G14 identities and save format",()=>{
  const joeRoll=(CASTE_ARCHIVE_LIGHT.indexOf(JOE)+.5)/CASTE_ARCHIVE_LIGHT.length;
  assert.ok(CASTE_ARCHIVE_LIGHT.includes(JOE));assert.equal(casteArchiveType(joeRoll,.1,299.99),null);assert.equal(casteArchiveType(joeRoll,.1,300),JOE);
  const marshalRoll=(ARCHIVE_ROSTER.indexOf(MARSHAL)+.5)/ARCHIVE_ROSTER.length;
  assert.ok(ARCHIVE_ROSTER.includes(MARSHAL));assert.equal(archiveRosterType(marshalRoll,.7,46),MARSHAL);
  for(const subject of subjects){
    for(const id of [dorsal(subject),east(subject),west(subject)]){
      const e=INDIVIDUAL_SPRITES[id];assert.ok(e);assert.equal(e.category,"enemy");assert.equal(e.sourceWork,"G14");
      assert.equal(e.visualStatus,"GENERATED_REVIEW_PENDING");
      if(id!==MARSHAL)assert.equal(e.mirrorSafe,false,"new asymmetric poses never mirror");
      const presence=spriteMissionPresence(e);assert.equal(presence.artUse,"runtime_pose");
      assert.equal(presence.routes.length,1);const route=presence.routes[0];
      assert.equal(route.id,"mission_salvage");assert.equal(route.role,"archive_pool");assert.equal(route.from,subject===JOE?300:45);
    }
    assert.ok(Object.values(FILM_SURVIVALS).every(m=>m.horde.every(row=>row.type!==subject)),"no fictional dedicated G14 mission route");
    const {run,enemy}=fixture(subject);Object.assign(enemy,{rTicks:1,rAngle:Math.PI});
    const saved=serializeRun(run),restored=restoreRun(saved);assert.ok(restored);assert.equal(serializeRun(restored),saved);assert.equal(restored.rng,run.rng);
    assert.deepEqual(restored.enemies[0],enemy);assert.equal(saved.includes("__three_quarter"),false);assert.equal(saved.includes("__topdown_revised"),false);
    assert.equal(individualSpriteForHeading(subject,restored.viewProjection,restored.enemies[0].rAngle),INDIVIDUAL_SPRITES[west(subject)]);
  }
});
