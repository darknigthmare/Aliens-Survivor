import test from "node:test";
import assert from "node:assert/strict";
import {create,step,openSurvivalChest,cancelChestChoice,equipWeapon,raisePassive} from "./core.mjs";
import {serializeRun} from "./save.mjs";
import {setContextProjection,groundScale,depthSorted} from "./mission-projection.mjs";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {individualSpriteDefinition,loadIndividualSprite,individualSpriteForView} from "./individual-sprites-v145.mjs";
import {drawEvolutionChest} from "./hangar-art.mjs";
import {drawFieldCase} from "./field-case.mjs";
import {equipmentPropId,equipmentPropGeometry,equipmentPropArtwork,drawEquipmentPropLabel,
  drawEquipmentPropGauge,updateEvolutionChestPreview} from "./interactive-prop-art-v165.mjs";

const subjects=["prop_evolution_chest","prop_field_case"],states=["closed","open"];
const cases=subjects.flatMap(subject=>states.map(state=>[subject,state]));
const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
globalThis.Image=class{
  constructor(){this.complete=true;}
  set src(value){this.source=value;const e=bySource.get(String(value));[this.naturalWidth,this.naturalHeight]=e?.dimensions??[512,512];}
  get src(){return this.source;}
};
const close=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`);
function record(projection="three-quarter"){
  const calls=[],ctx={measureText:text=>({width:text.length*6})};
  for(const name of ["save","restore","translate","scale","rotate","drawImage","fillRect","strokeRect","fillText","clearRect","setLineDash","beginPath","arc","stroke"])ctx[name]=(...args)=>calls.push([name,...args]);
  setContextProjection(ctx,projection);
  const sprites={evolution_chest:{name:"evolution_chest",complete:true,naturalWidth:512,naturalHeight:512}};
  const medical=Object.fromEntries(states.map(state=>[state,{name:"medical_"+state,complete:true,naturalWidth:256,naturalHeight:204}]));
  return {ctx,calls,sprites,medical};
}
const kitFor=(state,progress=0)=>({reserve:24,site:{x:120,y:140,openedAt:state==="closed"?24:0,progress}});
function paintCase(ctx,subject,state,sprites,medical,queue,overlays){
  const actor=(y,draw)=>queue.push({y,draw}),overlay=draw=>overlays.push(draw);
  return subject===subjects[0]?drawEvolutionChest(ctx,{x:120,y:140,kind:"boss"},sprites,actor,state)
    :drawFieldCase(ctx,kitFor(state,12),24,medical,actor,overlay);
}

test("V165 states have exact explicit identities and no generic projection alias",()=>{
  for(const [subject,state]of cases){
    const id=equipmentPropId(subject,state),entry=individualSpriteDefinition(id);
    assert.equal(id,subject+"__three_quarter_"+state);assert.ok(entry);assert.equal(entry.propState,state);
    assert.equal(individualSpriteForView(subject,"three-quarter"),null);
  }
  for(const [subject,state]of [["__proto__","open"],["constructor","closed"],[subjects[0],"online"],[subjects[1],"sealed"],["prop_archive_case","open"]])assert.equal(equipmentPropId(subject,state),null);
});

test("V165 geometry keeps rectangular PNG aspects and rejects swapped or incompatible metadata",()=>{
  for(const [subject,state]of cases){
    const entry=individualSpriteDefinition(equipmentPropId(subject,state)),image={naturalWidth:entry.dimensions[0],naturalHeight:entry.dimensions[1]};
    const art=equipmentPropGeometry(entry,image,subject,state);assert.ok(art);
    close(art.width,entry.drawWidth);close(art.height,entry.drawWidth*image.naturalHeight/image.naturalWidth);
    close(art.bounds.bottom,(entry.alphaBounds32[3]/image.naturalHeight-entry.anchor[1])*art.height);
    for(const patch of [{id:"other"},{subjectId:"prop_archive_case"},{propState:state==="open"?"closed":"open"},{projectionDefault:true},{mirrorSafe:true},{displayOnly:true},{facing:"east"},{anchor:[NaN,.7]},{alphaBounds32:[0,0,image.naturalWidth+1,image.naturalHeight]},{dimensions:[image.naturalWidth,image.naturalHeight+1]},{directionCoverage:[]}]){
      assert.equal(equipmentPropGeometry({...entry,...patch},image,subject,state),null);
    }
  }
});

test("V165 bodies queue at unchanged ground coordinates, with ground-only medical reach and late readouts",()=>{
  for(const [subject,state]of cases){
    const {ctx,calls,sprites,medical}=record(),queue=[],overlays=[];
    const art=paintCase(ctx,subject,state,sprites,medical,queue,overlays);assert.ok(art);
    assert.equal(queue.length,1);assert.equal(queue[0].y,140);assert.equal(calls.some(c=>c[0]==="drawImage"),false);
    assert.equal(calls.some(c=>c[0]==="arc"),subject===subjects[1]);
    const order=[];
    for(const actor of depthSorted([{y:141,draw:()=>order.push("front")},{y:140,draw:()=>{order.push("prop");queue[0].draw();}},{y:139,draw:()=>order.push("rear")}]))actor.draw();
    for(const overlay of overlays){order.push("gauge");overlay();}
    assert.deepEqual(order,["rear","prop","front",...(subject===subjects[1]?["gauge"]:[])]);
    assert.ok(calls.some(c=>c[0]==="scale"&&c[2]===1/groundScale("three-quarter")));
    assert.equal(calls.find(c=>c[0]==="drawImage")[1],loadIndividualSprite(equipmentPropId(subject,state)).image);
  }
});

test("V165 unavailable states preserve matching V164 fallbacks and never invent an open chest body",()=>{
  for(const [subject,state]of cases){
    const resource=loadIndividualSprite(equipmentPropId(subject,state)),image=resource.image,anchorX=resource.entry.anchor[0];
    for(const mode of ["pending","failed","invalid"]){
      if(mode==="pending")resource.image={complete:false,naturalWidth:0,naturalHeight:0};
      if(mode==="failed")resource.failed=true;if(mode==="invalid")resource.entry.anchor[0]=NaN;
      try{
        const {ctx,calls,sprites,medical}=record(),queue=[],overlays=[];
        assert.equal(equipmentPropArtwork(ctx,subject,state),null);
        assert.equal(paintCase(ctx,subject,state,sprites,medical,queue,overlays),undefined);
        assert.equal(queue.length,0);assert.equal(overlays.length,0);
        const draw=calls.find(c=>c[0]==="drawImage");
        if(subject===subjects[0]){
          if(state==="open")assert.equal(draw,undefined);
          else assert.deepEqual(draw,["drawImage",sprites.evolution_chest,98,112,44,44]);
        }else assert.deepEqual(draw,["drawImage",medical[state],102,116,36,29]);
      }finally{resource.image=image;resource.failed=false;resource.entry.anchor[0]=anchorX;}
    }
  }
});

test("V165 topdown keeps the historical rectangles, gauge and absence of pending chest art",()=>{
  const {ctx,calls,sprites,medical}=record("topdown"),queue=[],overlays=[];
  drawEvolutionChest(ctx,{x:120,y:140},sprites,(...a)=>queue.push(a));
  drawEvolutionChest(ctx,{x:120,y:140},sprites,(...a)=>queue.push(a),"open");
  drawFieldCase(ctx,kitFor("open",30),24,medical,(...a)=>queue.push(a),(...a)=>overlays.push(a));
  assert.deepEqual(calls.filter(c=>c[0]==="drawImage"),[["drawImage",sprites.evolution_chest,98,112,44,44],["drawImage",medical.open,102,116,36,29]]);
  assert.deepEqual(calls.filter(c=>c[0]==="fillRect"),[["fillRect",107,149,26,3],["fillRect",107,149,13,3]]);
  assert.equal(queue.length,0);assert.equal(overlays.length,0);
});

test("V165 BOSS and treatment readouts stay upright and outside their measured silhouettes",()=>{
  const {ctx,calls}=record(),chest=equipmentPropArtwork(ctx,subjects[0],"open"),medical=equipmentPropArtwork(ctx,subjects[1],"open");
  drawEquipmentPropLabel(ctx,chest,120,140,"BOSS");
  const label=calls.find(c=>c[0]==="fillRect");close(label[2]+label[4],chest.bounds.top-8);
  calls.length=0;drawEquipmentPropGauge(ctx,medical,120,140,.5);
  assert.ok(calls.some(c=>c[0]==="scale"&&c[2]===1/groundScale("three-quarter")));
  assert.deepEqual(calls.filter(c=>c[0]==="fillRect"),[["fillRect",-13,medical.bounds.bottom+7,26,3],["fillRect",-13,medical.bounds.bottom+7,13,3]]);
});

test("V165 chest choices use real pending coordinates, cancel restores closed and instant rewards leave no open chest",()=>{
  for(const type of ["complete","evolution"]){
    const s=create(7,"weapon_m41a","mission_extract");s.p.rank=8;
    if(type==="evolution"){
      s.p.cadence=3;assert.ok(equipWeapon(s,"weapon_m56"));s.supportWeapons[0].rank=8;
      for(let i=0;i<3;i++)assert.ok(raisePassive(s,"passive_stabilizer"));
    }
    s.chests.push({x:s.p.x,y:s.p.y,kind:"boss"});assert.ok(openSurvivalChest(s,0));
    assert.equal(s.pendingChest.type,type);assert.equal(s.chests.length,0);
    const before=serializeRun(s),{ctx,calls,sprites}=record();
    drawEvolutionChest(ctx,s.pendingChest,sprites,undefined,"open");
    assert.equal(calls.find(c=>c[0]==="drawImage")[1],loadIndividualSprite(equipmentPropId(subjects[0],"open")).image);
    assert.equal(serializeRun(s),before);assert.ok(cancelChestChoice(s));assert.equal(s.pendingChest,null);assert.equal(s.chests.length,1);
  }
  const instant=create(7,"weapon_m41a","mission_extract");instant.chests.push({x:instant.p.x,y:instant.p.y,kind:"elite"});
  assert.ok(openSurvivalChest(instant,0));assert.equal(instant.chests.length,0);assert.equal(instant.pendingChest,null);assert.equal(instant.state,"run");
});

test("V165 medical art follows real placement, 17/18-tick opening, treatment, exhaustion and retrieval",()=>{
  for(const mission of ["mission_extract","mission_salvage","mission_survival"]){
    const s=create(7,"weapon_m41a",mission);s.nextSpawn=1e9;s.p.hp-=8;
    step(s,{medical:true});assert.ok(s.fieldCase.site);
    const selected=()=>{
      const {ctx,calls,medical}=record(),before=serializeRun(s);drawFieldCase(ctx,s.fieldCase,s.tick,medical);
      assert.equal(serializeRun(s),before);return calls.find(c=>c[0]==="drawImage")?.[1];
    };
    assert.equal(selected(),loadIndividualSprite(equipmentPropId(subjects[1],"closed")).image);
    while(s.tick-s.fieldCase.site.openedAt<17)step(s);
    assert.equal(selected(),loadIndividualSprite(equipmentPropId(subjects[1],"closed")).image);
    step(s);assert.equal(selected(),loadIndividualSprite(equipmentPropId(subjects[1],"open")).image);
    const initialHp=s.p.hp;while(s.fieldCase.reserve===24)step(s);
    assert.equal(s.fieldCase.reserve,20);assert.equal(s.p.hp,initialHp+4);
    s.fieldCase.reserve=1;s.fieldCase.site.progress=59;step(s);assert.equal(s.fieldCase.reserve,0);
    assert.equal(selected(),loadIndividualSprite(equipmentPropId(subjects[1],"closed")).image);
    step(s,{medical:true});assert.equal(s.fieldCase.site,null);assert.equal(selected(),undefined);
  }
});

test("V165 open chest preview requires a real pending choice and handles delayed resource readiness without changing offers",()=>{
  const {ctx,calls}=record(),preview={hidden:true,width:192,height:160,getContext:()=>ctx};
  const s=create(7,"weapon_m41a","mission_extract"),resource=loadIndividualSprite(equipmentPropId(subjects[0],"open")),image=resource.image;
  assert.equal(updateEvolutionChestPreview(preview,s),null);assert.equal(preview.hidden,true);
  s.state="upgrade";assert.equal(updateEvolutionChestPreview(preview,s),null);assert.equal(preview.hidden,true);
  s.state="run";s.p.rank=8;s.chests.push({x:s.p.x,y:s.p.y,kind:"boss"});assert.ok(openSurvivalChest(s,0));const before=serializeRun(s);
  resource.image={complete:false,naturalWidth:0,naturalHeight:0};
  try{
    assert.equal(updateEvolutionChestPreview(preview,s),null);assert.equal(preview.hidden,true);
    resource.image=image;assert.ok(updateEvolutionChestPreview(preview,s));assert.equal(preview.hidden,false);
    assert.equal(calls.filter(c=>c[0]==="drawImage").length,1);assert.equal(calls.find(c=>c[0]==="drawImage")[1],image);
    updateEvolutionChestPreview(preview,s);assert.equal(calls.filter(c=>c[0]==="drawImage").length,1);
    resource.failed=true;assert.equal(updateEvolutionChestPreview(preview,s),null);assert.equal(preview.hidden,true);resource.failed=false;
    assert.equal(serializeRun(s),before);assert.ok(cancelChestChoice(s));assert.equal(updateEvolutionChestPreview(preview,s),null);assert.equal(preview.hidden,true);
  }finally{resource.image=image;resource.failed=false;}
});
