import test from "node:test";
import assert from "node:assert/strict";
import {create, step} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {beginWorld, encodeWorld, decodeWorld, getZone, stepWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {cameraFor, drawScene} from "./world-render.mjs";
import {createProjectionIndex, individualSpriteGeometry, drawIndividualResource} from "./individual-sprites-v145.mjs";
import {MISSION_VIEW_KEY, groundScale, initialiseMissionView, carryMissionView, screenToWorld, worldToScreen, screenDirectionToWorld, screenHeadingToWorld, setContextProjection, depthSorted} from "./mission-projection.mjs";
import {bindMissionViewControls, missionViewLink, missionViewStorage} from "./mission-view-ui.mjs";
import {beginApres, advanceApres, decodeApres} from "./campagne-apres-v142.mjs";
import {drawSensorWarnings} from "./radar.mjs";

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test("new deployments select a view; resumed and legacy runs retain their own camera", () => {
  const storage = {getItem:key=>key===MISSION_VIEW_KEY?"three-quarter":null};
  assert.equal(initialiseMissionView({}, {storage}).viewProjection, "three-quarter");
  assert.equal(initialiseMissionView({}, {storage, query:new URLSearchParams("vue=topdown")}).viewProjection, "topdown");
  assert.equal(initialiseMissionView({viewProjection:"topdown"}, {storage, resumed:true, query:new URLSearchParams("vue=three-quarter")}).viewProjection, "topdown");
  assert.equal(initialiseMissionView({}, {storage, resumed:true}).viewProjection, "topdown");
  assert.equal(initialiseMissionView({}, {storage:{getItem(){throw Error("blocked");}}}).viewProjection, "topdown");
});

test("the actual settings event synchronises mission controls, saved preference and launch URL", t => {
  const previousStorage=globalThis.localStorage,previousLocation=globalThis.location,stored=new Map();
  globalThis.localStorage={getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,value)};
  globalThis.location={href:"https://example.test/prototype/accueil.html"};
  t.after(()=>{if(previousStorage===undefined)delete globalThis.localStorage;else globalThis.localStorage=previousStorage;if(previousLocation===undefined)delete globalThis.location;else globalThis.location=previousLocation;});
  const controls=[new EventTarget(),new EventTarget()],reports=[{textContent:""}],run={viewProjection:"topdown"};
  const root={querySelectorAll:selector=>selector==="[data-mission-view]"?controls:reports};
  let changes=0;const refresh=bindMissionViewControls({root,getRun:()=>run,onChange:()=>changes++});
  controls[0].value="three-quarter";controls[0].dispatchEvent(new Event("change"));
  assert.equal(changes,1);assert.equal(run.viewProjection,"three-quarter");
  assert.equal(controls[1].value,"three-quarter");assert.equal(stored.get(MISSION_VIEW_KEY),"three-quarter");
  assert.match(reports[0].textContent,/secours/);
  const launch=new URL(missionViewLink("./index.html?contrat=mission_survival&reprendre=1"));
  assert.equal(launch.searchParams.get("vue"),"three-quarter");
  assert.equal(launch.searchParams.get("contrat"),"mission_survival");assert.equal(launch.searchParams.get("reprendre"),"1");
  run.viewProjection="topdown";refresh();assert.equal(controls[0].value,"topdown");
});

test("both real save codecs round-trip the optional view and reject unknown camera values", () => {
  for (const viewProjection of ["topdown", "three-quarter"]) {
    const run = {...create(71), viewProjection};
    assert.equal(restoreRun(serializeRun(run)).viewProjection, viewProjection);
    const worldRun = {...beginWorld(hadley), viewProjection};
    assert.equal(decodeWorld(encodeWorld(worldRun), hadley).viewProjection, viewProjection);
  }
  assert.equal(restoreRun(serializeRun(create(71))).viewProjection, undefined);
  assert.equal(decodeWorld(encodeWorld(beginWorld(hadley)), hadley).viewProjection, undefined);
  assert.throws(()=>restoreRun(serializeRun({...create(71), viewProjection:"isometric"})), /vue de mission/);
  assert.equal(decodeWorld(encodeWorld({...beginWorld(hadley), viewProjection:"isometric"}), hadley), null);
});

test("campaign replacement and a replay after loss carry the view through the actual Après save codec", () => {
  const first=carryMissionView({viewProjection:"three-quarter"},beginApres());
  first.hp=0;first.result="lost";
  const next=carryMissionView(first,advanceApres(first));
  assert.ok(next);
  const decoded=decodeApres(encodeWorld(next));assert.ok(decoded);
  assert.equal(initialiseMissionView(decoded.s,{resumed:true}).viewProjection,"three-quarter");
  assert.equal(carryMissionView(first,null),null);
});

test("a browser which denies the localStorage getter can still select a session camera", t => {
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,get(){throw new DOMException("Unavailable","SecurityError");}});
  t.after(()=>{if(descriptor)Object.defineProperty(globalThis,"localStorage",descriptor);else delete globalThis.localStorage;});
  assert.equal(missionViewStorage(),null);
  assert.equal(initialiseMissionView({}, {storage:missionViewStorage(),query:new URLSearchParams("vue=three-quarter")}).viewProjection,"three-quarter");
});

test("camera elevation, visible ground bounds and inverse point targeting agree at screen edges", () => {
  close(groundScale("three-quarter"), Math.sin(35*Math.PI/180));
  for (const viewProjection of ["topdown", "three-quarter"]) for (const [width, height] of [[360,740],[1280,720]]) {
    const state = {...beginWorld(hadley), viewProjection}, zone = getZone(hadley,state.zone);
    const camera = cameraFor(zone,state,width,height);
    close(camera.w * camera.scale, width);
    close(camera.h * camera.scale * camera.verticalScale, height);
    for (const point of [{x:0,y:0},{x:width,y:height},{x:width*.17,y:height*.81}]) {
      const restored = worldToScreen(screenToWorld(point,camera),camera);
      close(restored.x,point.x);close(restored.y,point.y);
    }
    const worldPoint = {x:state.player.x+9,y:state.player.y-7};
    const aimed = screenToWorld(worldToScreen(worldPoint,camera),camera);
    close(Math.atan2(aimed.y-state.player.y,aimed.x-state.player.x),Math.atan2(-7,9));
  }
});

test("screen-relative stick and diagonal movement retain world speed and intended on-screen bearing", () => {
  for (const mode of ["topdown","three-quarter"]) for (const [x,y] of [[1,1],[-1,-1],[0,.4],[.2,-.3],[0,0]]) {
    const movement=screenDirectionToWorld(x,y,mode);
    close(Math.hypot(movement.x,movement.y),Math.min(1,Math.hypot(x,y)));
    if(x||y) {
      close(Math.atan2(movement.y*groundScale(mode),movement.x),Math.atan2(y,x));
      close(screenHeadingToWorld(Math.atan2(y,x),mode),Math.atan2(movement.y,movement.x));
    }
  }
  assert.equal(screenHeadingToWorld(undefined,"three-quarter"),undefined);
});

test("offscreen sensor warnings project their contact but retain 11px screen text",()=>{
  const sy=groundScale("three-quarter"),run={state:"paused",p:{x:100,y:100},tick:0};
  const scan={contacts:[{id:1,type:"drone",x:700,y:120,vx:-2,vy:0,distance:700}]};
  const texts=[],ctx=new Proxy({}, {get(target,key){return target[key]??((...args)=>{if(key==="scale")throw Error("HUD text must not be scaled");if(key==="fillText")texts.push({font:ctx.font,args});});}});
  drawSensorWarnings(ctx,run,scan,{x:0,y:0,w:640,h:480/sy,verticalScale:sy,screenHeight:480});
  assert.equal(texts.length,1);assert.equal(texts[0].font,"11px monospace");
  close(texts[0].args[2],120*sy+16);
});

test("changing the presentation field cannot alter either simulation or collision results", () => {
  const survival=[create(31),{...create(31),viewProjection:"three-quarter"}];
  for(let tick=0;tick<150;tick++)for(const run of survival)step(run,{x:tick<80?1:-1,y:.3});
  delete survival[1].viewProjection;
  assert.equal(serializeRun(survival[0]),serializeRun(survival[1]));
  const expeditions=[beginWorld(hadley),{...beginWorld(hadley),viewProjection:"three-quarter"}];
  for(let tick=0;tick<90;tick++)for(const run of expeditions)stepWorld(hadley,run,{x:1,y:.3},1/60);
  delete expeditions[1].viewProjection;
  assert.equal(encodeWorld(expeditions[0]),encodeWorld(expeditions[1]));
});

test("projection variants resolve to the logical subject and never borrow a missing camera view", () => {
  const resolve=createProjectionIndex({
    caste:{id:"caste",projection:"topdown"},
    caste__three_quarter_east:{id:"caste__three_quarter_east",subjectId:"caste",projection:"three-quarter"},
    dorsalOnly:{id:"dorsalOnly",projection:"topdown"}
  });
  assert.equal(resolve("caste","topdown"),"caste");
  assert.equal(resolve("caste","three-quarter"),"caste__three_quarter_east");
  assert.equal(resolve("dorsalOnly","three-quarter"),null);
  assert.equal(resolve("unknown","topdown"),null);
});

test("a painted oblique body keeps its feet and aspect; heading can only use an allowed horizontal mirror", () => {
  const image={complete:true,naturalWidth:1200,naturalHeight:800};
  const entry={projection:"three-quarter",anchor:[.4,.8],widthFactor:6,facing:"east",mirrorSafe:false};
  for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
    const geometry=individualSpriteGeometry(entry,image,{x:90,y:100,radius:10,heading});
    assert.equal(geometry.angle,0);assert.equal(geometry.mirror,1);
    assert.equal(geometry.width,60);assert.equal(geometry.height,40);
    assert.equal(geometry.left,-24);assert.equal(geometry.top,-32);
  }
  const calls=[],ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage"].map(name=>[name,(...args)=>calls.push([name,...args])]));
  setContextProjection(ctx,"three-quarter");
  assert.ok(drawIndividualResource(ctx,{entry:{...entry,mirrorSafe:true},image},{x:90,y:100,radius:10,heading:Math.PI}));
  assert.equal(calls.some(([name])=>name==="rotate"),false);
  assert.deepEqual(calls.find(([name])=>name==="translate"),["translate",90,100]);
  const scale=calls.find(([name])=>name==="scale");assert.equal(scale[1],-1);close(scale[2]*groundScale("three-quarter"),1);
});

test("depth order uses support Y without mutating actor order, and the real expedition puts the player between contacts", () => {
  const actors=Object.freeze([{id:"tail-front",y:7},{id:"back",y:2},{id:"same",y:7}]);
  assert.deepEqual(depthSorted(actors).map(a=>a.id),["back","tail-front","same"]);
  assert.deepEqual(actors.map(a=>a.id),["tail-front","back","same"]);
  const state={...beginWorld(hadley),viewProjection:"three-quarter"};
  state.time=.2;state.enemies=[];state.squad.members=[];state.civilians=[];
  const base={zone:state.zone,x:state.player.x+2,kind:"warrior",hp:45,heading:0};
  state.pack.enemies=[{...base,y:state.player.y+2,moving:true},{...base,y:state.player.y-2,moving:false}];
  const frame=id=>({id,complete:true,naturalWidth:16});
  const back=frame("back"),front=frame("front"),torso=frame("player"),legs=frame("legs");
  const art={tiles:{wetScree:{}},props:{},patterns:new Map(),vehicles:{},creatures:{prowl_a:back,prowl_b:front},marine:{legs:{idle:legs},torso:{unarmed:torso,m41a:torso,service_pistol:torso,tracker_read:torso}}};
  const draws=[];let depth=0;
  const ctx=new Proxy({measureText:t=>({width:t.length*7}),createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})}, {get(target,key){return target[key]??((...args)=>{
    if(key==="save")depth++;if(key==="restore")assert.ok(--depth>=0);
    if(key==="drawImage")draws.push(args[0]);
    for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);
  });}});
  const before=encodeWorld(state);
  drawScene(ctx,660,380,hadley,state,art,{x:state.player.x+100,y:state.player.y-60});
  assert.equal(depth,0);assert.equal(encodeWorld(state),before);
  assert.ok(draws.indexOf(back)>=0&&draws.indexOf(back)<draws.indexOf(torso));
  assert.ok(draws.indexOf(torso)<draws.indexOf(front));
});
