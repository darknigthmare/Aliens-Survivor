import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {create} from "./core.mjs";
import {starterWeapon} from "./survival.mjs";
import {serializeRun} from "./save.mjs";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {loadIndividualSprite,individualSpriteForView} from "./individual-sprites-v145.mjs";
import {architectureFaceId,architectureGeometry,architectureArtwork,architectureInView,architectureOpacity,
  drawArchitectureFace,ARCHITECTURE_FADE_ALPHA} from "./architecture-art-v163.mjs";
import {decorDuPlan,facadesDuPlan,dessinerFacadesArt} from "./quartiers-art-v144.mjs";
import {dessinerArchitectureQuartiers,grilleDuPlan} from "./quartiers-v144.mjs";
import {surviePlan} from "./quartiers-survies-v144.mjs";
import {derelictPlan} from "./quartiers-derelict-v144.mjs";
import {groundScale,setContextProjection,depthSorted} from "./mission-projection.mjs";

const SUBJECTS=["prop_derelict_wall","prop_engineer_pillar","prop_engineer_niche"];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
const fixtureEntry=()=>({category:"prop",projection:"three-quarter",facing:"south",projectionDefault:false,
  mirrorSafe:false,runtimeUse:"authored_architecture_face",wallEdges:[4],directionCoverage:["south_authored"],
  anchor:[.5,.9],groundSpanUV:[[.1,.9],[.9,.9]],drawWidth:40,alphaBounds32:[100,100,900,1400]});
const fixtureImage=()=>({complete:true,naturalWidth:1000,naturalHeight:1500,id:"fixture"});

function surface(){
  const calls=[],stack=[],canvas={width:900,height:520};let m={a:1,b:0,c:0,d:1,e:0,f:0};
  const multiply=(a,b,c,d,e,f)=>{const p=m;m={a:p.a*a+p.c*b,b:p.b*a+p.d*b,c:p.a*c+p.c*d,d:p.b*c+p.d*d,e:p.a*e+p.c*f+p.e,f:p.b*e+p.d*f+p.f};};
  const fields=["fillStyle","strokeStyle","globalAlpha","font","textAlign","textBaseline","lineWidth"];
  const ctx=new Proxy({canvas,globalAlpha:1,lineWidth:1,getTransform:()=>({...m}),
    save(){stack.push({matrix:{...m},styles:Object.fromEntries(fields.map(k=>[k,this[k]]))});},
    restore(){assert.ok(stack.length,"save/restore balance");const old=stack.pop();m=old.matrix;Object.assign(this,old.styles);},
    translate(x,y){multiply(1,0,0,1,x,y);},scale(x,y){multiply(x,0,0,y,0,0);},
    rotate(a){multiply(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0);},
    measureText:text=>({width:String(text).length*6})
  },{get(target,key){return target[key]??((...args)=>{
    for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key+" must use finite coordinates");
    calls.push({op:key,args,matrix:{...m},...Object.fromEntries(fields.map(k=>[k,target[k]]))});
  });}});
  canvas.getContext=()=>ctx;return {ctx,calls,stack};
}
const images=calls=>calls.filter(c=>c.op==="drawImage"&&SUBJECTS.some(s=>c.args[0].id===architectureFaceId(s)));
const project=(ctx,projection="three-quarter")=>{setContextProjection(ctx,projection);ctx.scale(1,groundScale(projection));};
function installImages(t){
  const previous=globalThis.Image,bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
  globalThis.Image=class{set src(value){this.source=String(value);const e=bySource.get(this.source);this.id=e?.id??this.source;this.complete=true;
    [this.naturalWidth,this.naturalHeight]=e?.dimensions??[1254,1254];}get src(){return this.source;}};
  const resources={};
  for(const subject of SUBJECTS){const id=architectureFaceId(subject);assert.ok(INDIVIDUAL_SPRITES[id],id+" must be delivered");
    const r=loadIndividualSprite(id);assert.ok(r);r.failed=false;r.image.complete=true;resources[id]=r;}
  t.after(()=>{for(const r of Object.values(resources)){r.failed=false;r.image.complete=true;}
    if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  return resources;
}
function smallPlan(){
  const cols=8,rows=5,base=new Uint8Array(cols*rows),zone=new Uint8Array(cols*rows).fill(1);
  for(let x=0;x<cols;x++)base[3*cols+x]=1;
  base[2*cols+3]=1; // An original door remains excluded even when its current cell is closed.
  const defs=[{art:"ingenieur",grammaire:"bloc"}];return {cols,rows,base,zone,defs};
}
function realState(mission){
  const s=create(7,starterWeapon(mission),mission,undefined,{quartiersSurvies:true,quartiersDerelict:true,terrain:true});
  assert.ok(s.quartiers);s.viewProjection="three-quarter";
  const plan=mission==="mission_survival_derelict"?derelictPlan(7):surviePlan(mission,7);
  s.quartiers.ouverts.fill(true);s.grid=grilleDuPlan(plan,s.quartiers.ouverts);
  for(const q of s.terrain?.quartiers??[])q.ouvert=true;
  return {s,plan};
}

test("architecture geometry fixes a 32px support span, preserves aspect and rejects ambiguous or invalid contracts",()=>{
  const entry=fixtureEntry(),image=fixtureImage(),g=architectureGeometry(entry,image);assert.ok(g);
  close(g.width,40);close(g.height,60);close(g.top,-54);assert.deepEqual(g.bounds,{left:-16,top:-50,right:16,bottom:0});
  for(const change of [{category:"enemy"},{displayOnly:true},{projection:"topdown"},{facing:"east"},{projectionDefault:true},
    {mirrorSafe:true},{runtimeUse:"original_prop_view"},{wallEdges:[1,2,8]},{directionCoverage:[]},{drawWidth:39},
    {groundSpanUV:[[.9,.9],[.1,.9]]},{groundSpanUV:[[.1,.8],[.9,.9]],anchor:[.5,.85]},
    {anchor:[.4,.9]},{anchor:[NaN,.9]},{alphaBounds32:[0,0,1001,1400]},{alphaBounds32:[400,100,200,1400]}])
    assert.equal(architectureGeometry({...entry,...change},image),null,JSON.stringify(change));
});

test("architecture culling covers the entire upright silhouette and fade affects only an overlapping rear player",()=>{
  const art=architectureGeometry(fixtureEntry(),fixtureImage()),sy=groundScale("three-quarter");
  assert.equal(architectureInView(art,96,200,{x:90,y:100,w:40,h:30}),true,"support below viewport but top visible");
  assert.equal(architectureInView(art,96,200,{x:90,y:0,w:40,h:100}),false);
  assert.equal(architectureInView(art,96,200,{x:0,y:100,w:30,h:200}),false);
  assert.equal(architectureOpacity(art,{x:112,y:190,r:10},96,200),ARCHITECTURE_FADE_ALPHA);
  for(const player of [{x:112,y:200,r:10},{x:112,y:220,r:10},{x:30,y:190,r:10},{x:112,y:200-80/sy,r:10}])
    assert.equal(architectureOpacity(art,player,96,200),1);
});

test("architecture clips only the lateral cell and floor, keeps the full vertical image and restores context state",()=>{
  const entry=fixtureEntry(),image=fixtureImage(),art={...architectureGeometry(entry,image),resource:{entry,image,failed:false}};
  const {ctx,calls,stack}=surface();project(ctx);ctx.globalAlpha=.5;
  assert.equal(drawArchitectureFace(ctx,art,96,200,ARCHITECTURE_FADE_ALPHA),true);
  const body=calls.find(c=>c.op==="drawImage"),clip=calls.find(c=>c.op==="rect");assert.ok(body&&clip);
  assert.deepEqual(body.args.slice(1),[-20,-54,40,60]);close(body.matrix.a,1);close(body.matrix.d,1);
  close(body.matrix.e,112);close(body.matrix.f,200*groundScale("three-quarter"));close(body.globalAlpha,.16);
  close(clip.args[0],-16);close(clip.args[2],32);assert.ok(clip.args[3]>32);close(clip.args[1]+clip.args[3],0);
  close(ctx.globalAlpha,.5);assert.equal(stack.length,0);
  setContextProjection(ctx,"topdown");assert.equal(drawArchitectureFace(ctx,art,96,200),false);
});

test("derived architecture locations retain the existing cadence, ignore north/east/west-only faces and never occupy original doors",()=>{
  const plan=smallPlan(),before=JSON.stringify(plan),faces=facadesDuPlan(plan,plan.defs,7),decor=decorDuPlan(plan,plan.defs,7);
  assert.ok(faces.length);assert.equal(facadesDuPlan(plan,plan.defs,7),faces,"only derived positions are cached");
  for(const f of faces){assert.ok(decor.bords[f.index]&4);assert.equal(plan.base[f.index],0);assert.equal(plan.base[f.southIndex],1);
    assert.equal(f.depth,(f.y+1)*32);assert.equal(f.subject,f.x%3===0?SUBJECTS[1]:SUBJECTS[2]);}
  assert.ok(faces.some(f=>f.x===0&&f.y===2));assert.ok(faces.some(f=>f.x===1&&f.y===2));
  assert.ok(!faces.some(f=>f.x===3&&f.y===2));assert.equal(JSON.stringify(plan),before);
  for(const mission of ["mission_survival_p12","mission_survival_c17","mission_survival_derelict"]){
    const {plan:p}=realState(mission),actual=facadesDuPlan(p,p.defs,7),d=decorDuPlan(p,p.defs,7);assert.ok(actual.length>20);
    for(const f of actual){assert.equal(p.base[f.index],0);assert.equal(p.base[f.southIndex],1);assert.ok(d.bords[f.index]&4);
      assert.equal(!!p.sasCases?.[f.index],false,"a closed sas is not architectural masonry");}
  }
});

test("delivered architecture queues one upright body per open south face and checks readiness/openings on every stationary pass",t=>{
  const resources=installImages(t),plan=smallPlan(),s={quartiers:{},seed:7,grid:plan.base.slice(),p:{x:-100,y:300}},
    faces=facadesDuPlan(plan,plan.defs,7),before=JSON.stringify(s),{ctx,calls}=surface();project(ctx);
  const paint=()=>{const queue=[];const count=dessinerFacadesArt(ctx,s,plan,plan.defs,(y,draw)=>queue.push({y,draw}));
    assert.equal(count,queue.length);return queue;};
  const queue=paint();assert.equal(queue.length,faces.length);assert.equal(images(calls).length,0,"deferred exactly once");
  for(const {draw}of queue)draw();assert.equal(images(calls).length,faces.length);assert.equal(JSON.stringify(s),before);
  for(let i=0;i<faces.length;i++){const f=faces[i],body=images(calls)[i],entry=INDIVIDUAL_SPRITES[architectureFaceId(f.subject)];
    close(body.matrix.a,1);close(body.matrix.d,1);close(body.args[3],entry.drawWidth);
    const pivot=point(body.matrix,body.args[1]+body.args[3]*entry.anchor[0],body.args[2]+body.args[4]*entry.anchor[1]);
    close(pivot.x,(f.x+.5)*32);close(pivot.y,f.depth*groundScale("three-quarter"));}
  const face=faces[0];s.grid[face.southIndex]=0;assert.equal(paint().length,faces.length-1);
  s.grid[face.southIndex]=1;s.grid[face.index]=1;assert.equal(paint().length,faces.length-1);
  s.grid[face.index]=0;assert.equal(paint().length,faces.length);
  for(const mode of ["pending","failed","anchor"]){
    const r=resources[architectureFaceId(SUBJECTS[1])],anchor=r.entry.anchor[0];
    if(mode==="pending")r.image.complete=false;if(mode==="failed")r.failed=true;if(mode==="anchor")r.entry.anchor[0]=NaN;
    try{assert.equal(architectureArtwork(SUBJECTS[1]),null);
      assert.equal(paint().length,faces.filter(f=>f.subject!==SUBJECTS[1]).length);}
    finally{r.image.complete=true;r.failed=false;r.entry.anchor[0]=anchor;}
    assert.equal(paint().length,faces.length,"loading completion is visible without moving the camera or rebuilding the derived plan");
  }
  for(const subject of SUBJECTS)assert.equal(individualSpriteForView(subject,"three-quarter"),null,"facades are never generic or rotated views");
  setContextProjection(ctx,"topdown");assert.equal(paint().length,0);
});

test("real seed-7 mission routing excludes closed districts, opened cells, sas and the illustrated Space Jockey collision block",t=>{
  installImages(t);
  for(const mission of ["mission_survival_p12","mission_survival_c17","mission_survival_derelict"]){
    const {s,plan}=realState(mission),{ctx,calls}=surface();project(ctx);const before=serializeRun(s),queue=[];
    const n=dessinerArchitectureQuartiers(ctx,s,(y,draw)=>queue.push({y,draw}));assert.equal(n,queue.length);assert.ok(n>20);
    for(const q of queue)q.draw();assert.equal(images(calls).length,n);assert.equal(serializeRun(s),before);
    if(mission==="mission_survival_derelict"){
      const pilot=loadIndividualSprite("prop_space_jockey__three_quarter_east");assert.ok(pilot);pilot.image.complete=true;pilot.failed=false;
      const again=[],n2=dessinerArchitectureQuartiers(ctx,s,(y,draw)=>again.push({y,draw}));assert.equal(n2,n);
      const sy=groundScale("three-quarter");
      assert.ok(images(calls).every(c=>{const x=c.matrix.e/32-.5,y=c.matrix.f/sy/32-1;return !(x>=113&&x<=115&&y>=24&&y<=26);}));
    }
    s.quartiers.ouverts.fill(false);s.grid=grilleDuPlan(plan,s.quartiers.ouverts);
    assert.equal(dessinerArchitectureQuartiers(ctx,s,()=>{}),0,"new architectural zones are still closed at mission start");
  }
});

function actualSurvivalPass(ctx,s,calls){
  const source=readFileSync(new URL("./view.mjs",import.meta.url),"utf8"),start=source.indexOf("  const {COLS,ROWS}=grilleDe(s)"),
    end=source.indexOf("  drawAcidShield(ctx,s,reducedOrdnance);",start);assert.ok(start>=0&&end>start);
  const noop=()=>{},scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment:false,drill:false,patrol:false,
    groundScale,setContextProjection,depthSorted,dessinerArchitectureQuartiers,TILE:32,SURVIVAL_APC_MISSION:"unused",
    grilleDe:()=>({COLS:128,ROWS:88}),entryParams:new URLSearchParams(),terrainCache:{draw:()=>true},
    hangarSprites:{},outpostFixtures:{},serviceStructures:{},marineSprites:{},warriorRemainsSprites:{},
    individualTerrainImages:()=>[],sceneOf:()=>({doors:[]}),canExtract:()=>false,extractionStatus:()=>({active:false}),
    refreshFieldSettings:()=>true,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawFranchiseEnemy:(_ctx,e)=>calls.push({op:"actor",id:e.id,y:e.y}),
    drawMarine:()=>calls.push({op:"actor",id:"player",y:s.p.y}),drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  for(const name of ["drawShoulderLamp","circle","drawRelay","dessinerButin","dessinerGenre2","dessinerQuartiers","dessinerTerrain",
    "dessinerVaguesV143","drawWarriorRemains","drawLot3Pnj","drawLot4Poste","drawFieldCase","drawVentAlert","drawArchive","drawEvolutionChest","drawSamples"])scope[name]=noop;
  s.fieldCase=null;s.noisemaker=null;
  vm.runInNewContext(source.slice(start,end)+"\nctx.restore();",scope,{timeout:1000});
}

test("the actual mission actor pass draws each facade once between rear and front actors regardless of input order",t=>{
  installImages(t);
  for(const reverse of [false,true]){
    const {s,plan}=realState("mission_survival_p12"),f=facadesDuPlan(plan,plan.defs,7).find(f=>f.subject===SUBJECTS[1]&&f.x>35&&f.y>10&&f.y<45);
    assert.ok(f);s.p.x=(f.x+.5)*32;s.p.y=f.depth+100;
    s.enemies=[{id:"front",type:"fr_fixture",x:s.p.x,y:f.depth+30},{id:"rear",type:"fr_fixture",x:s.p.x,y:f.depth-48}];
    if(reverse)s.enemies.reverse();const {ctx,calls}=surface();actualSurvivalPass(ctx,s,calls);
    const sy=groundScale(s.viewProjection),ox=Math.max(0,Math.min(4096-900,s.p.x-450)),
      wh=Math.ceil(520/sy),oy=Math.max(0,Math.min(2816-wh,s.p.y-wh/2));
    const bodies=images(calls).filter(c=>Math.abs(c.matrix.e-((f.x+.5)*32-ox))<1e-8&&Math.abs(c.matrix.f-(f.depth-oy)*sy)<1e-8);
    assert.equal(bodies.length,1);const body=calls.indexOf(bodies[0]);
    assert.ok(calls.findIndex(c=>c.op==="actor"&&c.id==="rear")<body);
    assert.ok(calls.findIndex(c=>c.op==="actor"&&c.id==="front")>body);
  }
});
