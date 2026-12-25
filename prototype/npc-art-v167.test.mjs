import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {serializeRun,restoreRun} from "./save.mjs";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {drawLot3Pnj,lot3PnjStep,lot3PnjExtract} from "./contenu-lot3-v142.mjs";
import {drawLot4Poste} from "./contenu-lot4-v143.mjs";
import {fieldCaseCapacity,withinCaseReach} from "./field-case.mjs";
import {groundScale,setContextProjection,depthSorted} from "./mission-projection.mjs";
import {NPC_V167,npcV167Id,createNpcV167Scene} from "../scripts/npc_v167_fixtures.mjs";

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
function installImages(t){
  const previous=globalThis.Image,bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
  globalThis.Image=class{
    set src(value){this.source=String(value);const e=bySource.get(this.source);this.id=e?.id??this.source;this.complete=true;
      [this.naturalWidth,this.naturalHeight]=e?.dimensions??[1254,1254];}
    get src(){return this.source;}
  };
  const resources={};
  for(const {subject} of NPC_V167)for(const id of [subject,npcV167Id(subject),npcV167Id(subject,"west")]){
    assert.ok(INDIVIDUAL_SPRITES[id],id+" must be delivered");const r=loadIndividualSprite(id);assert.ok(r);
    r.failed=false;r.image.complete=true;resources[id]=r;
  }
  t.after(()=>{for(const r of Object.values(resources)){r.failed=false;r.image.complete=true;}
    if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  return resources;
}
function surface(){
  const calls=[],stack=[],canvas={width:900,height:520};let m={a:1,b:0,c:0,d:1,e:0,f:0};
  const multiply=(a,b,c,d,e,f)=>{const p=m;m={a:p.a*a+p.c*b,b:p.b*a+p.d*b,c:p.a*c+p.c*d,d:p.b*c+p.d*d,e:p.a*e+p.c*f+p.e,f:p.b*e+p.d*f+p.f};};
  const fields=["fillStyle","strokeStyle","globalAlpha","font","textAlign","textBaseline","lineWidth"];
  const ctx=new Proxy({canvas,globalAlpha:1,lineWidth:1,getTransform:()=>({...m}),
    save(){stack.push({matrix:{...m},styles:Object.fromEntries(fields.map(k=>[k,this[k]]))});},
    restore(){assert.ok(stack.length,"balanced canvas state");const old=stack.pop();m=old.matrix;Object.assign(this,old.styles);},
    translate(x,y){multiply(1,0,0,1,x,y);},scale(x,y){multiply(x,0,0,y,0,0);},
    rotate(a){multiply(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0);},
    measureText:text=>({width:String(text).length*6})
  },{get(target,key){return target[key]??((...args)=>{for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),String(key));
    calls.push({op:key,args,matrix:{...m},...Object.fromEntries(fields.map(k=>[k,target[k]]))});});}});
  canvas.getContext=()=>ctx;return {ctx,calls,stack};
}
const bodies=(calls,id)=>calls.filter(c=>c.op==="drawImage"&&(!id||c.args[0].id===id));
const labels=calls=>calls.filter(c=>c.op==="fillText");
function paint(scene){
  const out=surface(),{s,spec}=scene,before=serializeRun(s),overlays=[];
  out.ctx.scale(1,groundScale(s.viewProjection));setContextProjection(out.ctx,s.viewProjection);
  const result=spec.draw(out.ctx,s,fn=>overlays.push(fn));
  const bodyCalls=out.calls.length;for(const draw of overlays)draw();
  assert.equal(serializeRun(s),before,"drawing cannot change the run, RNG, camera or save");assert.equal(out.stack.length,0);
  return {...out,result,overlays,bodyCalls};
}
function verifyReady(scene,painted){
  const {s,k,spec,facing}=scene,{calls}=painted,id=npcV167Id(spec.subject,facing),entry=INDIVIDUAL_SPRITES[id];
  const images=bodies(calls);assert.equal(images.length,1,"one body, without dorsal or opposite-flank substitution");assert.equal(images[0].args[0].id,id);
  const body=images[0],[,x,y,w,h]=body.args;close(w,entry.drawWidth);close(h,w*entry.dimensions[1]/entry.dimensions[0]);
  close(body.matrix.a,1);close(body.matrix.d,1);close(body.matrix.b,0);close(body.matrix.c,0);
  const pivot=point(body.matrix,x+w*entry.anchor[0],y+h*entry.anchor[1]);close(pivot.x,k.x);close(pivot.y,k.y*groundScale(s.viewProjection));
  const top=point(body.matrix,x,y+h*entry.alphaBounds32[1]/entry.dimensions[1]).y;
  assert.equal(painted.overlays.length,1);assert.equal(labels(calls.slice(0,painted.bodyCalls)).length,0,"readouts are deferred beyond the body pass");
  const text=labels(calls);assert.equal(text.length,1);close(text[0].matrix.a,1);close(text[0].matrix.d,1);
  const panel=calls.find(c=>c.op==="fillRect"&&c.fillStyle==="#061214ee");assert.ok(panel);
  assert.ok(point(panel.matrix,0,panel.args[1]+panel.args[3]).y<=top-8+1e-8,"readout clears the whole opaque silhouette");
  const gauge=calls.find(c=>c.op==="strokeRect"&&c.strokeStyle==="#e8eef2");assert.equal(!!gauge,spec.field==="pnj"&&k.state==="suit");
  if(gauge){close(gauge.matrix.d,1);assert.ok(gauge.args[2]>=w*(entry.alphaBounds32[2]-entry.alphaBounds32[0])/entry.dimensions[0]+8);
    assert.ok(point(gauge.matrix,0,gauge.args[1]+gauge.args[3]+gauge.lineWidth/2).y<=top-8+1e-8);}
  const ring=calls.find(c=>c.op==="arc"&&c.args[2]===44),expected=k.state==="attente"||(spec.field==="poste"&&k.state==="service");
  assert.equal(!!ring,expected);if(ring){close(ring.matrix.d,groundScale(s.viewProjection));assert.ok(calls.indexOf(ring)<calls.indexOf(body));}
}

test("V167 genuine Archives seed selections retain their own contact, supply and casualty states in both authored flanks",t=>{
  installImages(t);
  for(const spec of NPC_V167)for(const stage of spec.stages)for(const facing of ["east","west"]){
    const scene=createNpcV167Scene(spec,{stage,facing}),out=paint(scene);
    assert.deepEqual({x:scene.k.x,y:scene.k.y},scene.support);
    if(stage==="dead"){
      assert.equal(out.result,true);assert.equal(bodies(out.calls).length,0);assert.equal(out.overlays.length,0);
      assert.deepEqual(labels(out.calls).map(c=>c.args[0]),["PERDU"]);
    }else{
      verifyReady(scene,out);const expected=scene.k.state==="attente"?(spec.field==="pnj"?"À SECOURIR":"ARMURIER ×3"):
        spec.field==="pnj"?"PNJ":stage==="depleted"?"ARMURIER FERMÉ":"ARMURIER ×2";
      assert.deepEqual(labels(out.calls).map(c=>c.args[0]),[expected]);
    }
    const restored=restoreRun(serializeRun(scene.s));assert.equal(restored.viewProjection,"three-quarter");
    assert.deepEqual(restored[spec.field],scene.k,"new art does not introduce animation or facing state into the save");
  }
});

test("V167 escort health readouts follow the actual critical thresholds without changing the new body",t=>{
  installImages(t);const spec=NPC_V167[0];
  for(const facing of ["east","west"])for(const [hp,color] of [[60,"#5fe07a"],[30,"#f2c14e"],[10,"#ff5a3c"]]){
    const scene=createNpcV167Scene(spec,{stage:"following",facing,health:hp}),out=paint(scene);verifyReady(scene,out);
    const base=out.calls.find(c=>c.op==="fillRect"&&c.fillStyle==="#3a2422"),fill=out.calls.find(c=>c.op==="fillRect"&&c.fillStyle===color);
    assert.ok(base&&fill);assert.equal(fill.args[2],Math.round(base.args[2]*hp/60));
  }
});

test("V167 an escorted employee can hide and be extracted without art changing her behavior or leaving a standing duplicate",t=>{
  installImages(t);const scene=createNpcV167Scene(NPC_V167[0],{stage:"following",depth:true}),{s,k}=scene,before={x:k.x,y:k.y};
  lot3PnjStep(s,{move:()=>assert.fail("the Company employee should hide from a nearby threat")});
  assert.deepEqual({x:k.x,y:k.y},before);verifyReady(scene,paint(scene));
  s.enemies=[];Object.assign(k,{x:s.exit.x,y:s.exit.y});assert.equal(lot3PnjExtract(s),450);
  const saved=restoreRun(serializeRun(s));assert.equal(saved.pnj.state,"sauve");
  const out=paint({...scene,s:saved,k:saved.pnj});assert.equal(out.result,false);assert.equal(bodies(out.calls).length,0);assert.equal(labels(out.calls).length,0);
});

test("V167 availability changes never borrow a ready opposite flank or an overhead NPC, including after a saved-camera resume",t=>{
  const resources=installImages(t);
  for(const spec of NPC_V167)for(const facing of ["east","west"]){
    const initial=createNpcV167Scene(spec,{facing}),s=restoreRun(serializeRun(initial.s)),scene={...initial,s,k:s[spec.field]};
    const r=resources[npcV167Id(spec.subject,facing)],image=r.image;
    for(const state of ["pending","ready","failed","ready"]){
      r.failed=state==="failed";r.image=state==="pending"?{complete:false,naturalWidth:0,naturalHeight:0}:image;
      try{const out=paint(scene);if(state==="ready")verifyReady(scene,out);
        else{assert.equal(bodies(out.calls).length,0);assert.equal(out.overlays.length,0);assert.equal(labels(out.calls).length,1);}
      }finally{r.image=image;r.failed=false;}
    }
  }
});

test("V167 the historical overhead camera keeps the original texture, planar heading and immediate annotations",t=>{
  installImages(t);
  for(const spec of NPC_V167)for(const facing of ["east","west"]){
    const scene=createNpcV167Scene(spec,{stage:spec.field==="pnj"?"following":"service",facing,projection:"topdown"}),out=paint(scene),image=bodies(out.calls);
    assert.equal(image.length,1);assert.equal(image[0].args[0].id,spec.subject);assert.equal(out.overlays.length,0);
    close(image[0].args[3],INDIVIDUAL_SPRITES[spec.subject].drawWidth);close(image[0].matrix.a,facing==="west"?-1:1);
    const restored=restoreRun(serializeRun(scene.s));assert.equal(restored.viewProjection,"topdown");
  }
});

const viewSource=readFileSync(new URL("./view.mjs",import.meta.url),"utf8");
const passStart=viewSource.indexOf("  const {COLS,ROWS}=grilleDe(s)"),passEnd=viewSource.indexOf("  drawAcidShield(ctx,s,reducedOrdnance);",passStart);
assert.ok(passStart>=0&&passEnd>passStart);
function actualMissionPass(ctx,s,calls){
  const noop=()=>{},scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment:false,drill:false,patrol:false,
    groundScale,setContextProjection,depthSorted,TILE:32,SURVIVAL_APC_MISSION:"unused",grilleDe:()=>({COLS:64,ROWS:44}),
    entryParams:new URLSearchParams(),terrainCache:{draw:()=>true},hangarSprites:{},outpostFixtures:{},serviceStructures:{},marineSprites:{},warriorRemainsSprites:{},outpostContacts:{},
    medicalSprites:{},medicalButton:{setAttribute:noop},lureSprite:{},lureCount:{},lureButton:{},fieldCaseCapacity,withinCaseReach,clearLine:()=>true,
    individualTerrainImages:()=>[],environmentPropArtwork:()=>null,sceneOf:()=>({doors:[]}),drawFloodMotion(){},volumeGrille(){},canExtract:()=>false,
    extractionStatus:()=>({active:false}),refreshFieldSettings:()=>true,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawFranchiseEnemy:(_ctx,e)=>calls.push({op:"enemy",id:e.id,y:e.y}),drawLot3Pnj,drawLot4Poste,
    drawMarine:()=>calls.push({op:"player"}),drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  for(const name of ["drawShoulderLamp","circle","drawRelay","drawArchive","drawCommonCrate","drawVentAlert","drawArchiveRemains","drawFieldCase","drawNoisemaker","dessinerButin","dessinerGenre2","dessinerQuartiers","dessinerTerrain","dessinerArchitectureQuartiers","dessinerVaguesV143","drawWarriorRemains"])scope[name]=noop;
  return vm.runInNewContext(viewSource.slice(passStart,passEnd)+"\nctx.restore();({ox,oy,W,H,sy});",scope,{timeout:1000});
}
test("V167 the unchanged real mission queue sorts each native NPC between collision-valid depth probes and paints annotations last",t=>{
  installImages(t);
  for(const spec of NPC_V167)for(const facing of ["east","west"]){
    const scene=createNpcV167Scene(spec,{stage:spec.field==="pnj"?"following":"service",facing,depth:true}),{s,k}=scene;
    const {ctx,calls,stack}=surface(),before=serializeRun(s),camera=actualMissionPass(ctx,s,calls);
    assert.equal(serializeRun(s),before);assert.equal(stack.length,0);
    const body=bodies(calls,npcV167Id(spec.subject,facing));assert.equal(body.length,1);
    const rear=calls.find(c=>c.op==="enemy"&&c.id===scene.fixtures.find(e=>e.side==="rear").id),front=calls.find(c=>c.op==="enemy"&&c.id===scene.fixtures.find(e=>e.side==="front").id);
    assert.ok(calls.indexOf(rear)<calls.indexOf(body[0])&&calls.indexOf(body[0])<calls.indexOf(front));
    const label=labels(calls).find(c=>Math.abs(c.matrix.e-(k.x-camera.ox))<1e-8&&Math.abs(c.matrix.f-(k.y-camera.oy)*camera.sy)<1e-8);
    assert.ok(label);assert.ok(calls.indexOf(label)>calls.indexOf(front));assert.ok(calls.indexOf(label)>calls.findIndex(c=>c.op==="player"));
  }
});
