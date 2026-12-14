import test from "node:test";
import assert from "node:assert/strict";
import {create,snapshot} from "./core.mjs";
import {derelictFiche,derelictPlan} from "./quartiers-derelict-v144.mjs";
import {grilleDuPlan,dessinerCaseQuartier} from "./quartiers-v144.mjs";
import {drawIndividualScenery} from "./individual-scenery-v145.mjs";
import {individualSpriteForView,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {setContextProjection} from "./mission-projection.mjs";

function canvas(projection="three-quarter") {
  const calls=[], ctx=new Proxy({calls,canvas:null}, {
    get(target,key) {
      if(key in target)return target[key];
      if(key==="fillRect")return (...args)=>calls.push({op:key,style:target.fillStyle,args});
      if(key==="drawImage")return (image,...args)=>calls.push({op:key,src:image.src,args});
      if(key==="getTransform")return ()=>({a:1,b:0,c:0,d:1});
      return (...args)=>calls.push({op:key,args});
    },
    set(target,key,value) {target[key]=value;return true;}
  });
  setContextProjection(ctx,projection);
  return ctx;
}
function tile(state,x,y,projection="three-quarter") {
  const ctx=canvas(projection);dessinerCaseQuartier(ctx,state,x,y);return ctx.calls;
}
const firstFill=calls=>calls.find(call=>call.op==="fillRect")?.style;

test("Space Jockey 3/4 : sol sous le siège chargé, secours et collisions inchangés",async t=>{
  const originalImage=globalThis.Image;
  delete globalThis.Image;
  t.after(()=>{if(originalImage===undefined)delete globalThis.Image;else globalThis.Image=originalImage;});
  const state=create(7,"weapon_m41a","mission_survival_derelict",undefined,{quartiersDerelict:true,terrain:true});
  const plan=derelictPlan(state.seed), seat=derelictFiche().formes.pilote.siege;
  assert.deepEqual(seat,[113,24,3,3]);
  state.quartiers.ouverts.fill(true);
  state.grid=grilleDuPlan(plan,state.quartiers.ouverts);
  for(const room of state.terrain.quartiers)room.ouvert=true;
  const before=snapshot(state), gridBefore=state.grid.slice(), baseBefore=plan.base.slice(), rngBefore=state.rng;

  await t.test("absence d'image, chargement, dimensions nulles et erreur gardent le mur",()=>{
    const unavailable=tile(state,113,24);
    assert.equal(firstFill(unavailable),"#0d0b12");
    globalThis.Image=class {complete=false;naturalWidth=0;naturalHeight=0;};
    const sprite=loadIndividualSprite(individualSpriteForView("prop_space_jockey","three-quarter").id);
    for(const status of [
      {complete:false,naturalWidth:0,naturalHeight:0,failed:false},
      {complete:true,naturalWidth:0,naturalHeight:1254,failed:false},
      {complete:true,naturalWidth:1254,naturalHeight:0,failed:false},
      {complete:false,naturalWidth:1254,naturalHeight:1254,failed:false},
      {complete:true,naturalWidth:1254,naturalHeight:1254,failed:true}
    ]){
      Object.assign(sprite.image,status);sprite.failed=status.failed;
      assert.deepEqual(tile(state,113,24),unavailable);
      assert.equal(drawIndividualScenery(canvas(),state),false);
    }
    sprite.failed=false;sprite.image.complete=false;
  });

  await t.test("seules les neuf cases changent, au profit du même sol que la salle",()=>{
    const sprite=loadIndividualSprite(individualSpriteForView("prop_space_jockey","three-quarter").id);
    const floor=loadIndividualSprite("prop_derelict_floor");
    Object.assign(floor.image,{complete:true,naturalWidth:1024,naturalHeight:1024});
    const prior=new Map();
    for(let y=22;y<29;y++)for(let x=111;x<118;x++)prior.set(`${x},${y}`,tile(state,x,y));
    Object.assign(sprite.image,{complete:true,naturalWidth:1254,naturalHeight:1254});
    let changed=0;
    for(let y=22;y<29;y++)for(let x=111;x<118;x++){
      const after=tile(state,x,y),isSeat=x>=113&&x<116&&y>=24&&y<27;
      if(isSeat){
        changed++;
        assert.notDeepEqual(after,prior.get(`${x},${y}`));
        assert.equal(firstFill(after),"#262330");
        assert.equal(after.filter(call=>call.op==="drawImage"&&call.src===floor.image.src).length,1);
        assert.ok(!after.some(call=>["#5b5568","#9a93ab"].includes(call.style)),"aucune face violette du mur");
        assert.equal(state.grid[y*plan.cols+x],0);
        assert.equal(plan.base[y*plan.cols+x],0);
      }else assert.deepEqual(after,prior.get(`${x},${y}`),`case voisine ${x},${y}`);
    }
    assert.equal(changed,9);
    const scenery=canvas();
    assert.equal(drawIndividualScenery(scenery,state),true);
    assert.deepEqual(scenery.calls.find(call=>call.op==="translate").args,[114.5*32,25.5*32]);
    const painted=scenery.calls.find(call=>call.op==="drawImage");
    assert.equal(painted.src,sprite.image.src);
    assert.equal(painted.args[2],112,"largeur et placement du siège préservés");
    floor.image.complete=false;
    assert.equal(firstFill(tile(state,113,24)),"#262330","sol procédural si sa texture est encore en chargement");
  });

  await t.test("vue de dessus et salle fermée conservent leur secours",()=>{
    assert.equal(firstFill(tile(state,113,24,"topdown")),"#0d0b12");
    const closed={...state,terrain:{...state.terrain,quartiers:state.terrain.quartiers.map(q=>({...q,ouvert:q.id!=="pilote"}))}};
    assert.equal(firstFill(tile(closed,113,24)),"#0d0b12");
    assert.equal(drawIndividualScenery(canvas(),closed),false);
    assert.equal(firstFill(tile({...state,terrain:null},113,24)),"#0d0b12");
  });

  assert.equal(snapshot(state),before);
  assert.deepEqual(state.grid,gridBefore);
  assert.deepEqual(plan.base,baseBefore);
  assert.equal(state.rng,rngBefore);
});
