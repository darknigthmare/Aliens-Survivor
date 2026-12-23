import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {create} from "./core.mjs";
import {serializeRun} from "./save.mjs";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {loadIndividualSprite,createHeadingIndex} from "./individual-sprites-v145.mjs";
import {npcObliqueGeometry,npcReadoutLayout} from "./npc-art-v162.mjs";
import {drawLot3Pnj,LOT3_PNJ_RULES} from "./contenu-lot3-v142.mjs";
import {drawLot4Poste,LOT4_PNJ_RULES} from "./contenu-lot4-v143.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {dessinerTerrain} from "./terrain-v144.mjs";
import {groundScale,setContextProjection,depthSorted} from "./mission-projection.mjs";

const MEDIC="pnj_medecin_colonie",TECH="pnj_technicien_poste",SYNTH="fr_wy_combat_synth";
const oblique=(id,facing="east")=>id+"__three_quarter_"+facing;
const facings=[["east",0],["west",Math.PI]];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});

function installImages(t){
  const previous=globalThis.Image,bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
  globalThis.Image=class{
    set src(value){this.source=String(value);const e=bySource.get(this.source);this.id=e?.id??this.source;this.complete=true;
      [this.naturalWidth,this.naturalHeight]=e?.dimensions??[1254,1254];this.width=this.naturalWidth;this.height=this.naturalHeight;}
    get src(){return this.source;}
  };
  const resources={};
  for(const subject of [MEDIC,TECH,SYNTH])for(const id of [subject,oblique(subject),...(subject===SYNTH?[]:[oblique(subject,"west")])]){
    assert.ok(INDIVIDUAL_SPRITES[id],id+" must be present in the delivered registry");
    const res=loadIndividualSprite(id);assert.ok(res);res.failed=false;res.image.complete=true;resources[id]=res;
  }
  t.after(()=>{for(const r of Object.values(resources)){r.failed=false;r.image.complete=true;}
    if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  return resources;
}

function surface(){
  const calls=[],stack=[],canvas={width:900,height:620};let m={a:1,b:0,c:0,d:1,e:0,f:0};
  const multiply=(a,b,c,d,e,f)=>{const p=m;m={a:p.a*a+p.c*b,b:p.b*a+p.d*b,c:p.a*c+p.c*d,d:p.b*c+p.d*d,e:p.a*e+p.c*f+p.e,f:p.b*e+p.d*f+p.f};};
  const fields=["fillStyle","strokeStyle","globalAlpha","font","textAlign","textBaseline","lineWidth"];
  const ctx=new Proxy({canvas,globalAlpha:1,lineWidth:1,getTransform:()=>({...m}),
    save(){stack.push({matrix:{...m},styles:Object.fromEntries(fields.map(k=>[k,this[k]]))});},
    restore(){assert.ok(stack.length,"canvas save/restore balance");const old=stack.pop();m=old.matrix;Object.assign(this,old.styles);},
    translate(x,y){multiply(1,0,0,1,x,y);},scale(x,y){multiply(x,0,0,y,0,0);},
    rotate(a){multiply(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0);},
    measureText:text=>({width:String(text).length*6}),
  },{get(target,key){return target[key]??((...args)=>{
    for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key+" must use finite coordinates");
    calls.push({op:key,args,matrix:{...m},...Object.fromEntries(fields.map(k=>[k,target[k]]))});
  });}});
  canvas.getContext=()=>ctx;return {ctx,calls,stack};
}
const images=(calls,id)=>calls.filter(c=>c.op==="drawImage"&&(!id||c.args[0].id===id));
const labels=calls=>calls.filter(c=>c.op==="fillText");
const spec=subject=>subject===MEDIC?{field:"pnj",draw:drawLot3Pnj,reach:LOT3_PNJ_RULES.reach}:{field:"poste",draw:drawLot4Poste,reach:LOT4_PNJ_RULES.reach};
function scenario(subject,state,projection="three-quarter",heading=0){
  const s=create(5,"weapon_m41a","mission_salvage"),kind=spec(subject),k=s[kind.field];
  assert.equal(k.type,subject);s.viewProjection=projection;Object.assign(k,{x:400,y:400,state});
  s.p.x=k.x+100*Math.cos(heading);s.p.y=k.y+100*Math.sin(heading);
  if(subject===TECH)k.uses=state==="epuise"?0:3;
  return {s,k,...kind};
}
function project(ctx,projection){const sy=groundScale(projection);ctx.scale(1,sy);setContextProjection(ctx,projection);return sy;}
function verifyBody(calls,id,k){
  const entry=INDIVIDUAL_SPRITES[id],bodies=images(calls,id);assert.equal(bodies.length,1);
  const body=bodies[0],[,x,y,w,h]=body.args;close(w,entry.drawWidth);close(h,w*entry.dimensions[1]/entry.dimensions[0]);
  close(body.matrix.a,1);close(body.matrix.d,1);
  close(body.matrix.b,0);close(body.matrix.c,0);
  const pivot=point(body.matrix,x+w*entry.anchor[0],y+h*entry.anchor[1]);
  close(pivot.x,k.x);close(pivot.y,k.y*groundScale("three-quarter"));
  return {body,entry,top:point(body.matrix,x,y+h*entry.alphaBounds32[1]/entry.dimensions[1]).y,
    occupiedWidth:w*(entry.alphaBounds32[2]-entry.alphaBounds32[0])/entry.dimensions[0]};
}

test("NPC geometry uses the selected oblique drawWidth, alpha bounds and explicit support anchor",()=>{
  const entry={category:"npc",projection:"three-quarter",drawWidth:40,anchor:[.5,.9],alphaBounds32:[200,150,800,1400]},
    im={naturalWidth:1000,naturalHeight:1500},g=npcObliqueGeometry(entry,im);
  assert.ok(g);close(g.width,40);close(g.height,60);assert.deepEqual(g.bounds,{left:-12,top:-48,right:12,bottom:2});
  const empty=npcReadoutLayout(g),full=npcReadoutLayout(g,{largeur:34,hauteur:5,ratio:.5,couleur:"#f2c14e"});
  close(g.bounds.top-(empty.labelY+3),8);close(g.bounds.top-(full.gauge.y+full.gauge.hauteur+2),8);
  assert.ok(full.labelY+3<full.gauge.y-2);assert.ok(full.gauge.largeur>=g.bounds.right-g.bounds.left+8);
  for(const changes of [{drawWidth:0},{anchor:undefined},{anchor:[.5,2]},{alphaBounds32:[0,0,1001,1500]},{projection:"topdown"}])
    assert.equal(npcObliqueGeometry({...entry,...changes},im),null);
});

test("the heading index accepts explicitly authored NPC west flanks and preserves absent or excluded-flank fallbacks",()=>{
  for(const category of ["enemy","npc"]){
    const east={id:"east",subjectId:"person",category,projection:"three-quarter",facing:"east",mirrorSafe:false,directionCoverage:["east_authored"]};
    const west={...east,id:"west",facing:"west",projectionDefault:false,runtimeUse:"authored_character_direction",directionCoverage:["west_authored"]};
    const resolve=createHeadingIndex({east,west});
    assert.equal(resolve("person","three-quarter",0),"east");assert.equal(resolve("person","three-quarter",Math.PI),"west");
    assert.equal(resolve("person","three-quarter",Math.PI/2),"east");
    assert.equal(createHeadingIndex({east})("person","three-quarter",Math.PI),null,"missing west keeps tactical fallback");
    for(const changes of [{displayOnly:true},{projectionDefault:true},{mirrorSafe:true},{runtimeUse:"inspection_only"},
      {directionCoverage:[]},{category:"prop"},{category:"hero"},{category:category==="npc"?"enemy":"npc"}]){
      const selected=createHeadingIndex({east,west:{...west,...changes}},()=>"east");
      assert.equal(selected("person","three-quarter",Math.PI),null,JSON.stringify(changes));
    }
  }
});

test("ready NPCs use both authored flanks at their own size and support point, with upright readouts above their complete silhouettes",t=>{
  installImages(t);
  for(const [facing,heading] of facings)for(const subject of [MEDIC,TECH])for(const state of subject===MEDIC?["attente","suit"]:["attente","service","epuise"]){
    const {ctx,calls,stack}=surface(),{s,k,draw,reach}=scenario(subject,state,"three-quarter",heading);project(ctx,s.viewProjection);
    const before=serializeRun(s),overlays=[];assert.equal(draw(ctx,s,fn=>overlays.push(fn)),true);
    const geometry=verifyBody(calls,oblique(subject,facing),k);assert.equal(labels(calls).length,0);assert.equal(overlays.length,1);
    assert.equal(images(calls,oblique(subject,facing==="east"?"west":"east")).length,0,"never borrow or mirror the opposite flank");
    overlays[0]();assert.equal(serializeRun(s),before);assert.equal(stack.length,0);
    const text=labels(calls);assert.equal(text.length,1);close(text[0].matrix.a,1);close(text[0].matrix.d,1);
    const panel=calls.find(c=>c.op==="fillRect"&&c.fillStyle==="#061214ee");assert.ok(panel);
    assert.ok(point(panel.matrix,panel.args[0],panel.args[1]+panel.args[3]).y<=geometry.top-8+1e-8);
    const gauge=calls.find(c=>c.op==="strokeRect"&&c.strokeStyle==="#e8eef2");
    assert.equal(!!gauge,subject===MEDIC&&state==="suit");
    if(gauge){close(gauge.matrix.a,1);close(gauge.matrix.d,1);assert.ok(gauge.args[2]>=geometry.occupiedWidth+8);
      assert.ok(point(gauge.matrix,0,gauge.args[1]+gauge.args[3]+gauge.lineWidth/2).y<=geometry.top-8+1e-8);}
    const ring=calls.find(c=>c.op==="arc"&&c.args[2]===reach);
    const expectedRing=state==="attente"||(subject===TECH&&state==="service");assert.equal(!!ring,expectedRing);
    if(ring){close(ring.matrix.d,groundScale("three-quarter"));assert.ok(calls.indexOf(ring)<calls.indexOf(geometry.body));}
  }
});

test("the medic health gauge retains all three thresholds and its bounded fill",t=>{
  installImages(t);
  for(const [,heading] of facings)for(const [hp,color] of [[60,"#5fe07a"],[30,"#f2c14e"],[10,"#ff5a3c"]]){
    const {ctx,calls}=surface(),{s,k}=scenario(MEDIC,"suit","three-quarter",heading);k.hp=hp;project(ctx,s.viewProjection);drawLot3Pnj(ctx,s);
    const empty=calls.find(c=>c.op==="fillRect"&&c.fillStyle==="#3a2422"),fill=calls.find(c=>c.op==="fillRect"&&c.fillStyle===color);
    assert.ok(empty&&fill);assert.equal(fill.args[2],Math.round(empty.args[2]*hp/60));assert.equal(fill.args[3],5);
  }
});

test("pending, failed or malformed east/west NPC resources never borrow a dorsal or the opposite flank",t=>{
  const resources=installImages(t);
  for(const [facing,heading] of facings)for(const subject of [MEDIC,TECH])for(const mode of ["pending","failed","bounds","anchor"]){
    const res=resources[oblique(subject,facing)],entry=res.entry,right=entry.alphaBounds32[2],anchor=entry.anchor[0];
    if(mode==="pending")res.image.complete=false;if(mode==="failed")res.failed=true;
    if(mode==="bounds")entry.alphaBounds32[2]=Number.MAX_SAFE_INTEGER;
    if(mode==="anchor")entry.anchor[0]=NaN;
    try{
      const {ctx,calls,stack}=surface(),{s,draw}=scenario(subject,"attente","three-quarter",heading);
      project(ctx,s.viewProjection);const overlays=[],before=serializeRun(s);assert.equal(draw(ctx,s,fn=>overlays.push(fn)),true);
      assert.equal(images(calls).length,0);assert.equal(overlays.length,0);assert.equal(labels(calls).length,1);
      assert.equal(stack.length,0);assert.equal(serializeRun(s),before);
    }finally{res.image.complete=true;res.failed=false;entry.alphaBounds32[2]=right;entry.anchor[0]=anchor;}
  }
  for(const subject of [MEDIC,TECH])for(const heading of [Math.PI/2,-Math.PI/2]){
    const {ctx,calls}=surface(),{s,draw}=scenario(subject,"attente","three-quarter",heading);project(ctx,s.viewProjection);draw(ctx,s);
    assert.equal(images(calls,oblique(subject)).length,1,"north/south ties retain the existing east-selection convention");
  }
});

test("dead, rescued, absent and hostile NPC states keep their historical rendering guards",t=>{
  installImages(t);
  for(const [subject,state,expected] of [[MEDIC,"mort",true],[MEDIC,"sauve",false],[MEDIC,"absent",false],[TECH,"hostile",false],[TECH,"absent",false]]){
    const {ctx,calls,stack}=surface(),{s,draw}=scenario(subject,state);project(ctx,s.viewProjection);
    const overlays=[];assert.equal(draw(ctx,s,fn=>overlays.push(fn)),expected);assert.equal(images(calls).length,0);assert.equal(overlays.length,0);
    assert.equal(stack.length,0);assert.deepEqual(labels(calls).map(c=>c.args[0]),state==="mort"?["PERDU"]:[]);
  }
});

test("dorsal NPCs retain their original texture width, labels, gauge position and immediate painting",t=>{
  installImages(t);
  for(const subject of [MEDIC,TECH]){
    const {ctx,calls,stack}=surface(),{s,k,draw}=scenario(subject,subject===MEDIC?"suit":"service","topdown");project(ctx,s.viewProjection);
    const overlays=[],before=serializeRun(s);draw(ctx,s,fn=>overlays.push(fn));
    const body=images(calls,subject);assert.equal(body.length,1);assert.equal(images(calls,oblique(subject)).length,0);
    close(body[0].args[3],INDIVIDUAL_SPRITES[subject].drawWidth);assert.equal(overlays.length,0);
    const text=labels(calls)[0],at=point(text.matrix,text.args[1],text.args[2]);close(at.y,k.y-34);
    if(subject===MEDIC){const gauge=calls.find(c=>c.op==="fillRect"&&c.fillStyle==="#3a2422");assert.deepEqual(gauge.args,[-17,32,34,5]);}
    assert.equal(stack.length,0);assert.equal(serializeRun(s),before);
  }
});

function actualSurvivalPass(ctx,s,calls){
  const source=readFileSync(new URL("./view.mjs",import.meta.url),"utf8"),start=source.indexOf("  const {COLS,ROWS}=grilleDe(s)"),
    end=source.indexOf("  drawAcidShield(ctx,s,reducedOrdnance);",start);assert.ok(start>=0&&end>start);
  const noop=()=>{},scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment:false,drill:false,patrol:false,
    groundScale,setContextProjection,depthSorted,dessinerTerrain,TILE:32,SURVIVAL_APC_MISSION:"unused",grilleDe:()=>({COLS:128,ROWS:88}),
    entryParams:new URLSearchParams(),terrainCache:{draw:()=>true},hangarSprites:{},outpostFixtures:{},serviceStructures:{},
    marineSprites:{},warriorRemainsSprites:{},individualTerrainImages:()=>[],sceneOf:()=>({doors:[]}),canExtract:()=>false,
    extractionStatus:()=>({active:false}),refreshFieldSettings:()=>true,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawFranchiseEnemy:(context,e,...args)=>{
      const pivot=point(context.getTransform(),e.x,e.y);calls.push({op:"enemy-start",id:e.id,pivot});
      const result=drawFranchiseEnemy(context,e,...args);calls.push({op:"enemy-end",id:e.id,pivot});return result;
    },drawLot3Pnj,drawLot4Poste,drawMarine:()=>calls.push({op:"player"}),drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  for(const name of ["drawShoulderLamp","circle","drawRelay","dessinerButin","dessinerGenre2","dessinerQuartiers","dessinerArchitectureQuartiers","dessinerVaguesV143","drawWarriorRemains"])scope[name]=noop;
  vm.runInNewContext(source.slice(start,end)+"\nctx.restore();",scope,{timeout:1000});
}

test("the real Survival pass paints both NPCs once between rear and front actors, then their annotations",t=>{
  installImages(t);
  for(const [facing] of facings){
  const {ctx,calls,stack}=surface(),s=create(5,"weapon_m41a","mission_salvage");
  s.viewProjection="three-quarter";s.quartiers={};s.terrain=null;s.fieldCase=null;s.noisemaker=null;s.sector=null;s.archiveRemains=null;
  for(const key of ["chests","crates","ventAlerts","cacheTerminals","sentries","acid","warriorRemains","drops","mines","strikes","zones","bullets","enemyShots","effects"])s[key]=[];
  Object.assign(s.pnj,{x:360,y:320,state:"suit",hp:30});Object.assign(s.poste,{x:440,y:320,state:"service"});Object.assign(s.p,{x:facing==="west"?250:550,y:360});
  s.enemies=[{id:2,type:SYNTH,x:440,y:335,r:11,hp:70,rTicks:0,rWindup:0},{id:1,type:SYNTH,x:360,y:305,r:11,hp:70,rTicks:0,rWindup:0}];
  const before=JSON.stringify(s);actualSurvivalPass(ctx,s,calls);assert.equal(JSON.stringify(s),before);assert.equal(stack.length,0);
  const synthetics=images(calls,oblique(SYNTH,facing));assert.equal(synthetics.length,facing==="east"?2:0);
  const synthPivots=calls.filter(c=>c.op==="enemy-start").sort((a,b)=>a.pivot.y-b.pivot.y);assert.equal(synthPivots.length,2);
  const rearEnd=calls.find(c=>c.op==="enemy-end"&&c.id===synthPivots[0].id);
  for(const subject of [MEDIC,TECH]){
    const body=images(calls,oblique(subject,facing));assert.equal(body.length,1);
    assert.ok(calls.indexOf(rearEnd)<calls.indexOf(body[0])&&calls.indexOf(body[0])<calls.indexOf(synthPivots[1]));
  }
  if(facing==="west")assert.equal(images(calls,oblique(SYNTH)).length,0,"missing west cannot borrow the ready east body");
  assert.deepEqual(labels(calls).map(c=>c.args[0]),["PNJ","ATELIER ×3"]);
  for(const text of labels(calls))assert.ok(calls.indexOf(text)>calls.findIndex(c=>c.op==="player"));
  }
});

test("the combat synthetic uses its authored east flank and widthFactor, while missing west and loading/error states retain fallback",t=>{
  const resources=installImages(t),enemy={id:1,type:SYNTH,x:400,y:400,r:11,hp:70,rTicks:0,rWindup:0};
  assert.equal(INDIVIDUAL_SPRITES[oblique(SYNTH,"west")],undefined,"the rejected west attempt is not a delivered runtime view");
  for(const mode of ["ready","pending","failed","anchor"]){
    const id=oblique(SYNTH),res=resources[id],entry=res.entry,{ctx,calls}=surface();project(ctx,"three-quarter");
    const anchor=entry.anchor[0];res.image.complete=mode!=="pending";res.failed=mode==="failed";if(mode==="anchor")entry.anchor[0]=NaN;
    try{
      drawFranchiseEnemy(ctx,enemy,{x:500,y:400},0);
      const body=images(calls,id);assert.equal(body.length,mode==="ready"?1:0);
      if(body.length){close(body[0].args[3],enemy.r*entry.widthFactor);close(body[0].matrix.a,1);close(body[0].matrix.d,1);}
      assert.equal(images(calls,SYNTH).length,0);
      assert.equal(images(calls,oblique(SYNTH,"west")).length,0);
    }finally{res.image.complete=true;res.failed=false;entry.anchor[0]=anchor;}
  }
  const {ctx,calls}=surface();project(ctx,"three-quarter");drawFranchiseEnemy(ctx,enemy,{x:300,y:400},0);
  assert.equal(images(calls).length,0,"ready east and dorsal images cannot substitute for an absent west flank");
  assert.ok(calls.some(c=>c.op==="lineTo"),"the tactical humanoid fallback still paints its body");
});
