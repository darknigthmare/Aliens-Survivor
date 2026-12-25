import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {generatorObliqueGeometry} from "./generator-art-v161.mjs";
import {drawGenerator} from "./world-generator-art.mjs";
import {GENERATOR} from "./world-generator.mjs";
import {drawScene} from "./world-render.mjs";
import {startCareer} from "./world-career.mjs";
import {launchCampaign} from "./world-progression.mjs";
import {encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {dessinerTerrain,TERRAIN} from "./terrain-v144.mjs";
import {groundScale,setContextProjection,depthSorted} from "./mission-projection.mjs";

const INTACT="prop_base_generator__three_quarter",DEAD="prop_base_generator_destroyed__three_quarter";
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const image=(id,w=16,h=16)=>({id,complete:true,naturalWidth:w,naturalHeight:h,width:w,height:h});

function installImages(t){
  const previous=globalThis.Image;
  const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(entry=>[String(entry.src),entry]));
  globalThis.Image=class{
    set src(value){
      this.source=String(value);
      const entry=bySource.get(this.source);
      this.id=entry?.id??this.source;this.complete=true;
      [this.naturalWidth,this.naturalHeight]=entry?.dimensions??[1254,1254];
      this.width=this.naturalWidth;this.height=this.naturalHeight;
    }
    get src(){return this.source;}
  };
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  const resources={};
  for(const id of [INTACT,DEAD,"prop_base_generator","prop_base_generator_destroyed"]){
    assert.ok(INDIVIDUAL_SPRITES[id],id+" must be present in the delivered registry");
    const resource=loadIndividualSprite(id);assert.ok(resource);
    resource.failed=false;resource.image.complete=true;resources[id]=resource;
  }
  return resources;
}

function surface(width=900,height=620){
  const calls=[],stack=[],canvas={width,height};
  let matrix={a:1,b:0,c:0,d:1,e:0,f:0};
  const multiply=(a,b,c,d,e,f)=>{
    const m=matrix;matrix={a:m.a*a+m.c*b,b:m.b*a+m.d*b,c:m.a*c+m.c*d,d:m.b*c+m.d*d,e:m.a*e+m.c*f+m.e,f:m.b*e+m.d*f+m.f};
  };
  const ctx=new Proxy({canvas,globalAlpha:1,
    getTransform:()=>({...matrix}),
    save(){stack.push({matrix:{...matrix},fillStyle:this.fillStyle,strokeStyle:this.strokeStyle,globalAlpha:this.globalAlpha,font:this.font});},
    restore(){assert.ok(stack.length,"balanced canvas saves");const old=stack.pop();matrix=old.matrix;
      for(const field of ["fillStyle","strokeStyle","globalAlpha","font"])this[field]=old[field];},
    translate(x,y){multiply(1,0,0,1,x,y);},scale(x,y){multiply(x,0,0,y,0,0);},
    rotate(a){multiply(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0);},
    setTransform(a,b,c,d,e,f){matrix=typeof a==="object"?{...a}:{a,b,c,d,e,f};},
    createPattern:()=>({setTransform(){}}),createLinearGradient:()=>({addColorStop(){}}),
    createRadialGradient:()=>({addColorStop(){}}),measureText:text=>({width:String(text).length*7}),
  },{get(target,key){return target[key]??((...args)=>{
    for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key+" must receive finite geometry");
    calls.push({op:key,args,matrix:{...matrix},fillStyle:target.fillStyle,strokeStyle:target.strokeStyle,
      alpha:target.globalAlpha,font:target.font});
  });}});
  canvas.getContext=()=>ctx;
  return {ctx,calls,stack};
}
const screen=(call,x,y)=>({x:call.matrix.a*x+call.matrix.c*y+call.matrix.e,y:call.matrix.b*x+call.matrix.d*y+call.matrix.f});
const paints=(calls,id)=>calls.filter(call=>call.op==="drawImage"&&call.args[0].id===id);
const generatorLabel=calls=>calls.find(call=>call.op==="fillText"&&String(call.args[0]).startsWith("GÉNÉRATEUR"));

function career(hp=600){
  const state=startCareer(hadley);assert.ok(launchCampaign(state,"normal","colonial"));
  state.zone=GENERATOR.zone;state.player.x=GENERATOR.x+2;state.player.y=GENERATOR.y;
  state.generator={version:1,hp};return state;
}
function camera(ctx,projection,scale){
  const verticalScale=groundScale(projection),c={x:GENERATOR.x-20,y:GENERATOR.y-20,w:40,h:40,scale,verticalScale};
  ctx.scale(scale,scale*verticalScale);ctx.translate(-c.x,-c.y);setContextProjection(ctx,projection);return c;
}

test("generator attachments use the same normalized source coordinates and footprint scale as their PNG",()=>{
  const entry={projection:"three-quarter",anchor:[.5,.8],alphaBounds32:[100,50,900,450],
    statusLightUV:[.46,.36],statusLightRadiiUV:[.08,.04],runtimeWidthScale:1.25};
  const geometry=generatorObliqueGeometry(entry,image("fixture",1000,500),32);
  assert.ok(geometry);close(geometry.width,40);close(geometry.height,20);
  close(geometry.light.x,-1.6);close(geometry.light.y,-8.8);close(geometry.light.rx,3.2);close(geometry.light.ry,.8);
  assert.deepEqual(geometry.bounds,{left:-16,top:-14,right:16,bottom:2});
  assert.equal(generatorObliqueGeometry({...entry,alphaBounds32:[0,0,1001,500]},image("bad",1000,500),32),null);
  assert.equal(generatorObliqueGeometry({...entry,projection:"topdown"},image("dorsal",1000,500),32),null);
});

test("the ready base artwork keeps its glass attached, its label clear and its health gauge upright at every camera zoom",t=>{
  const resources=installImages(t);
  for(const hp of [600,300,0])for(const scale of [2.7,7,25]){
    const {ctx,calls,stack}=surface(),s=career(hp),c=camera(ctx,"three-quarter",scale);
    const before=encodeWorld(s);drawGenerator(ctx,s,c,true);assert.equal(encodeWorld(s),before);assert.equal(stack.length,0);
    const id=hp?INTACT:DEAD,entry=INDIVIDUAL_SPRITES[id],body=paints(calls,id);
    assert.equal(body.length,1);const call=body[0],source=resources[id].image;
    const [,left,top,w,h]=call.args;close(w,GENERATOR.radius*2.6*(entry.runtimeWidthScale??1));
    close(call.matrix.a,scale);close(call.matrix.d,scale);
    const label=generatorLabel(calls);assert.ok(label);close(label.matrix.a,1);close(label.matrix.d,1);
    const imageTop=screen(call,0,top+h*entry.alphaBounds32[1]/source.naturalHeight).y;
    const labelBottom=screen(label,0,hp===300?7:3).y;
    assert.ok(labelBottom<=imageTop-8+1e-8,"label/gauge must remain above the painted silhouette, including at the far zoom");
    const glasses=calls.filter(item=>item.op==="ellipse"&&["#98e6c8","#e2af59","#d9694f"].includes(item.fillStyle));
    assert.equal(glasses.length,hp?1:0,"destroyed glass must stay unlit");
    if(hp){
      const glass=glasses[0],expected=screen(call,left+w*entry.statusLightUV[0],top+h*entry.statusLightUV[1]);
      const actual=screen(glass,glass.args[0],glass.args[1]);close(actual.x,expected.x);close(actual.y,expected.y);
      close(glass.args[2],w*entry.statusLightRadiiUV[0]);close(glass.args[3],h*entry.statusLightRadiiUV[1]);
      close(glass.matrix.a,glass.matrix.d);
    }
    const gauges=calls.filter(item=>item.op==="fillRect"&&item.args[1]===4&&item.args[3]===3);
    assert.equal(gauges.length,hp===300?2:0);
    if(gauges.length)close(gauges[1].args[2]/gauges[0].args[2],.5);
  }
});

test("pending or failed oblique states retain the existing fallback and never borrow the other state",t=>{
  const resources=installImages(t);
  for(const hp of [600,0])for(const failed of [false,true]){
    const id=hp?INTACT:DEAD,resource=resources[id];resource.image.complete=failed;resource.failed=failed;
    const {ctx,calls,stack}=surface(),s=career(hp),c=camera(ctx,"three-quarter",7),queue=[],overlays=[];
    drawGenerator(ctx,s,c,true,(y,draw)=>queue.push({y,draw}),draw=>overlays.push(draw));
    assert.equal(queue.length,0);assert.equal(overlays.length,0);assert.equal(stack.length,0);
    assert.equal(calls.filter(item=>item.op==="drawImage").length,0,"no ready intact, destroyed or dorsal image can hide a missing selected view");
    assert.ok(generatorLabel(calls));assert.ok(calls.some(item=>item.op==="arc"&&item.args[2]===.42));
    resource.image.complete=true;resource.failed=false;
  }
});

test("invalid oblique attachment bounds retain procedural fallbacks at both runtime call sites",t=>{
  installImages(t);
  const bounds=INDIVIDUAL_SPRITES[INTACT].alphaBounds32,originalRight=bounds[2];
  bounds[2]=Number.MAX_SAFE_INTEGER;
  try{
    const {ctx,calls,stack}=surface(),s=career(),c=camera(ctx,"three-quarter",7),queue=[];
    drawGenerator(ctx,s,c,true,(y,draw)=>queue.push({y,draw}),draw=>queue.push({draw}));
    assert.equal(queue.length,0);assert.equal(calls.filter(item=>item.op==="drawImage").length,0);
    assert.ok(calls.some(item=>item.op==="arc"&&item.args[2]===.42));assert.equal(stack.length,0);
    calls.length=0;dessinerTerrain(ctx,district(),(y,draw)=>queue.push({y,draw}),draw=>queue.push({draw}));
    assert.equal(queue.length,0);assert.equal(calls.filter(item=>item.op==="drawImage").length,0);
    assert.ok(calls.some(item=>item.op==="fillRect"&&item.args[2]===26&&item.args[3]===26));assert.equal(stack.length,0);
  }finally{bounds[2]=originalRight;}
});

test("ready dorsal generators keep their original scale, ground indicator and immediate painter order",t=>{
  installImages(t);
  for(const hp of [600,0]){
    const {ctx,calls,stack}=surface(),s=career(hp),c=camera(ctx,"topdown",7),queue=[];
    const before=encodeWorld(s);drawGenerator(ctx,s,c,true,(y,draw)=>queue.push({y,draw}),draw=>queue.push({draw}));
    const id=hp?"prop_base_generator":"prop_base_generator_destroyed",body=paints(calls,id);
    assert.equal(body.length,1);assert.equal(queue.length,0);assert.equal(stack.length,0);assert.equal(encodeWorld(s),before);
    close(body[0].args[3],GENERATOR.radius*2.6);close(body[0].matrix.d,7);
    const label=generatorLabel(calls);close(label.matrix.d,1);
    const labelAt=screen(label,label.args[1],label.args[2]);
    close(labelAt.y,(GENERATOR.y-c.y-GENERATOR.radius*1.1-.35)*7-3);
    const lens=calls.filter(item=>item.op==="arc"&&item.args[2]===.26);
    assert.equal(lens.length,hp?1:0);
  }
});

test("the real Expedition draws an elevated generator once between rear and foreground actors, then its readable label",t=>{
  installImages(t);
  for(const hp of [600,0]){
    const s=career(hp);s.viewProjection="three-quarter";
    s.enemies=[];s.pack.enemies=[];s.horde.enemies=[];s.squad.members=[];s.civilians=[];
    const apc=s.vehicles.find(v=>v.kind==="apc"),ship=s.vehicles.find(v=>v.kind==="dropship");
    Object.assign(apc,{zone:s.zone,x:GENERATOR.x-4,y:GENERATOR.y-5,heading:0});
    Object.assign(ship,{zone:s.zone,x:GENERATOR.x+4,y:GENERATOR.y+5,heading:0});
    for(const v of s.vehicles)if(v!==apc&&v!==ship)v.zone="not-in-scene";
    const marine=image("marine"),art={tiles:{wetScree:{}},props:{},patterns:new Map(),creatures:{},
      vehicles:{apc:image("rear-apc"),dropship:image("front-ship")},
      marine:{legs:{idle:marine},torso:{unarmed:marine,m41a:marine,service_pistol:marine,tracker_read:marine}}};
    const {ctx,calls,stack}=surface(),before=encodeWorld(s);drawScene(ctx,900,620,hadley,s,art,null);
    assert.equal(encodeWorld(s),before);assert.equal(stack.length,0);
    const id=hp?INTACT:DEAD;assert.equal(paints(calls,id).length,1);
    const rear=calls.findIndex(item=>item.op==="drawImage"&&item.args[0].id==="rear-apc"),
      body=calls.indexOf(paints(calls,id)[0]),front=calls.findIndex(item=>item.op==="drawImage"&&item.args[0].id==="front-ship"),
      label=calls.indexOf(generatorLabel(calls));
    assert.ok(rear>=0&&front>=0,"both comparison vehicles must be visible");
    assert.ok(rear<body&&body<front,"the support point, not the top of the casing, determines depth");
    assert.ok(label>front,"the screen-size readout remains above foreground actors");
  }
});

function district(){
  return {missionId:"mission_survival",viewProjection:"three-quarter",quartiers:{},p:{x:320,y:350,r:10},tick:7,
    state:"run",exit:{x:1000,y:1000},terrain:{quartiers:[{id:"test",ouvert:true}],
      generateurs:[{x:10,y:10,quartier:"test",relance:false,charge:TERRAIN.generateurTicks/2}],
      bouches:[],portes:[],cuves:[],conduites:[],appuis:[],flaques:[],sentinelles:[]},
    enemies:[{id:"front",type:"fr_test",x:336,y:348,r:10},{id:"back",type:"fr_test",x:336,y:324,r:10}],
    chests:[],crates:[],ventAlerts:[],cacheTerminals:[],sentries:[],acid:[],warriorRemains:[],drops:[],mines:[],strikes:[],zones:[],bullets:[],enemyShots:[],effects:[]};
}

// Execute the actual Survival drawing pass up to its actor/overlay flush. The
// unrelated terrain cache, HUD and effects are inert fixtures; the delivered
// renderer, generator placement, sorting and both new call sites are unchanged.
function actualSurvivalPass(ctx,s,calls){
  const source=readFileSync(new URL("./view.mjs",import.meta.url),"utf8"),
    start=source.indexOf("  const {COLS,ROWS}=grilleDe(s)"),end=source.indexOf("  drawAcidShield(ctx,s,reducedOrdnance);",start);
  assert.ok(start>=0&&end>start,"the actual drawing-pass boundaries must exist");
  const noop=()=>{},scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment:false,drill:false,patrol:false,
    groundScale,setContextProjection,depthSorted,dessinerTerrain,TILE:32,SURVIVAL_APC_MISSION:"unused",
    grilleDe:()=>({COLS:128,ROWS:88}),entryParams:new URLSearchParams(),terrainCache:{draw:()=>true},
    hangarSprites:{},outpostFixtures:{},serviceStructures:{},marineSprites:{},warriorRemainsSprites:{},
    individualTerrainImages:()=>[],sceneOf:()=>({doors:[]}),
    canExtract:()=>false,extractionStatus:()=>({active:false}),refreshFieldSettings:()=>true,enemyInView:()=>true,
    isEnemyConcealed:()=>false,drawFranchiseEnemy:(_ctx,enemy)=>calls.push({op:"actor",id:enemy.id,y:enemy.y}),
    drawMarine:()=>calls.push({op:"actor",id:"player",y:s.p.y}),drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  for(const name of ["drawShoulderLamp","circle","drawRelay","dessinerButin","dessinerGenre2","dessinerQuartiers","dessinerArchitectureQuartiers","dessinerVaguesV143",
    "drawWarriorRemains","drawLot3Pnj","drawLot4Poste"])scope[name]=noop;
  vm.runInNewContext(source.slice(start,end)+"\nctx.restore();",scope,{timeout:1000});
}

test("the actual Survival pass sorts each district generator once, keeps relaunch indicators attached and paints its label last",t=>{
  installImages(t);
  for(const relance of [false,true]){
    const {ctx,calls,stack}=surface(),s=district();s.terrain.generateurs[0].relance=relance;
    const before=JSON.stringify(s);actualSurvivalPass(ctx,s,calls);assert.equal(JSON.stringify(s),before);assert.equal(stack.length,0);
    const bodies=paints(calls,INTACT);assert.equal(bodies.length,1);
    const body=calls.indexOf(bodies[0]),back=calls.findIndex(item=>item.op==="actor"&&item.id==="back"),
      front=calls.findIndex(item=>item.op==="actor"&&item.id==="front");
    assert.ok(back<body&&body<front,"the new casing must cover actors behind it and yield to actors in front");
    const lens=calls.find(item=>item.op==="ellipse"&&item.fillStyle===(relance?"#7fe0a0":"#ff8a5c"));
    assert.ok(lens);close(lens.matrix.a,lens.matrix.d);
    const [image,left,top,w,h]=bodies[0].args,entry=INDIVIDUAL_SPRITES[INTACT];
    const lensAt=screen(lens,lens.args[0],lens.args[1]),expected=screen(bodies[0],left+w*entry.statusLightUV[0],top+h*entry.statusLightUV[1]);
    close(lensAt.x,expected.x);close(lensAt.y,expected.y);
    const label=generatorLabel(calls);
    if(relance)assert.equal(label,undefined);
    else {
      assert.ok(label);assert.ok(calls.indexOf(label)>front);close(label.matrix.a,1);close(label.matrix.d,1);
      const imageTop=screen(bodies[0],0,top+h*entry.alphaBounds32[1]/image.naturalHeight).y;
      assert.ok(screen(label,label.args[1],label.args[2]).y<=imageTop-8+1e-8);
      assert.ok(calls.some(item=>item.op==="arc"&&item.args[2]===20&&item.strokeStyle==="#ffbf43"),"interaction ring remains on the ground");
    }
  }
});

test("closed districts and inactive or distant campaign generators remain absent even with ready new images",t=>{
  installImages(t);
  const {ctx,calls,stack}=surface(),s=district();setContextProjection(ctx,"three-quarter");s.terrain.quartiers[0].ouvert=false;
  const actors=[],overlays=[];dessinerTerrain(ctx,s,(y,draw)=>actors.push({y,draw}),draw=>overlays.push(draw));
  assert.equal(actors.length,0);assert.equal(overlays.length,0);assert.equal(paints(calls,INTACT).length,0);
  calls.length=0;const state=career(),c={x:0,y:0,w:40,h:40,scale:7,verticalScale:groundScale("three-quarter")};
  drawGenerator(ctx,state,c,true);assert.equal(calls.length,0);
  state.zone="operations";drawGenerator(ctx,state,c,true);assert.equal(calls.length,0);
  state.zone=GENERATOR.zone;delete state.career;drawGenerator(ctx,state,c,true);assert.equal(calls.length,0);assert.equal(stack.length,0);
});
