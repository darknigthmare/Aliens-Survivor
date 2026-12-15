import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {INDIVIDUAL_SPRITES as V155} from "./individual-sprite-registry-v155.mjs";
import {INDIVIDUAL_SPRITES as CURRENT,INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {individualSpriteForView,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {drawIndividualScenery} from "./individual-scenery-v145.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";
import {spriteMissionPresence,spriteDestinationHref} from "./individual-sprite-missions-v151.mjs";
import {hadley} from "./world-hadley.mjs";
import {beginWorld,encodeWorld} from "./world-engine.mjs";
import {drawScene,sceneryFor} from "./world-render.mjs";
import {uplinkLayout,uplinkVisible,drawHadleyUplink,isHadleyUplink} from "./world-uplink-v155.mjs";
const manifest=JSON.parse(readFileSync(new URL("../data/individual-sprites-v155.json",import.meta.url),"utf8"));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function surface(width=900,height=620){
  const calls=[],stack=[],canvas={width,height};
  let matrix={a:1,b:0,c:0,d:1,e:0,f:0};
  function multiply(a,b,c,d,e,f){const m=matrix;matrix={a:m.a*a+m.c*b,b:m.b*a+m.d*b,c:m.a*c+m.c*d,d:m.b*c+m.d*d,e:m.a*e+m.c*f+m.e,f:m.b*e+m.d*f+m.f};}
  const record=(op,args)=>calls.push({op,args,matrix:{...matrix},font:ctx.font});
  const ctx=new Proxy({canvas,calls,
    getTransform:()=>({...matrix}),
    save(){stack.push({...matrix});},restore(){assert.ok(stack.length);matrix=stack.pop();},
    translate(x,y){multiply(1,0,0,1,x,y);},scale(x,y){multiply(x,0,0,y,0,0);},
    rotate(a){multiply(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0);},
    setTransform(a,b,c,d,e,f){matrix=typeof a==="object"?{...a}:{a,b,c,d,e,f};},
    createPattern:()=>({setTransform(){}}),
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    measureText:text=>({width:String(text).length*7}),isContextLost:()=>false,
  },{get(target,key){return target[key]??((...args)=>{for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);record(key,args);});}});
  canvas.getContext=()=>ctx;
  return {ctx,calls,stack};
}

function readyResources(t){
  const previous=globalThis.Image;
  globalThis.Image=class {constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  for(const entry of manifest.entries){
    const resource=loadIndividualSprite(entry.id);
    Object.assign(resource.image,{complete:true,naturalWidth:entry.dimensions[0],naturalHeight:entry.dimensions[1]});
  }
}
const tower=hadley.zones.find(z=>z.id==="lv426").props.find(isHadleyUplink);

test("V155 adds exactly six independent views while preserving ten historical batches and mission routes",()=>{
  const old=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)<155).flatMap(([,b])=>Object.values(b));
  assert.equal(old.length,187);assert.equal(Object.keys(V155).length,6);
  for(const e of old)assert.equal(CURRENT[e.id],e);
  assert.equal(new Set(manifest.entries.map(e=>e.subjectId)).size,4);
  for(const e of manifest.entries){
    assert.equal(individualSpriteForView(e.subjectId,e.projection),V155[e.id]);
    const bytes=readFileSync(new URL("../"+e.path,import.meta.url));
    assert.equal(createHash("sha256").update(bytes).digest("hex"),e.sha256);
    const presence=spriteMissionPresence(V155[e.id]);assert.equal(presence.routes.length,1);
    const route=presence.routes[0],href=spriteDestinationHref(route,e.projection);
    assert.ok(href.endsWith("vue="+e.projection));
    assert.equal(route.id,e.subjectId==="fr_mantis_neca_2016"?"mission_salvage":e.subjectId==="prop_space_jockey"?"mission_survival_derelict":"hadley");
    if(e.category==="enemy")assert.equal(route.from,300);
  }
  const reused=manifest.entries.filter(e=>e.generationMethod==="historical_image_gen_reuse");
  assert.equal(reused.length,1);assert.equal(reused[0].cameraElevation,null);
});

test("the pilot-room renderer uses the new Space Jockey without moving its existing collision centre",t=>{
  readyResources(t);const entry=V155.prop_space_jockey__three_quarter_east,resource=loadIndividualSprite(entry.id);
  const {ctx,calls,stack}=surface();setContextProjection(ctx,"three-quarter");
  ctx.scale(2,2*groundScale("three-quarter"));
  const state={quartiers:{lieu:"derelict"},terrain:{quartiers:[{id:"pilote",ouvert:false}]}};
  assert.equal(drawIndividualScenery(ctx,state),false);
  state.terrain.quartiers[0].ouvert=true;const before=JSON.stringify(state);
  assert.equal(drawIndividualScenery(ctx,state),true);assert.equal(JSON.stringify(state),before);
  const call=calls.find(c=>c.op==="drawImage"&&c.args[0]===resource.image);assert.ok(call);
  close(call.args[3],112);close(call.matrix.a,2);close(call.matrix.d,2);
  close(call.matrix.e,114.5*32*2);close(call.matrix.f,25.5*32*2*groundScale("three-quarter"));assert.equal(stack.length,0);
});

test("uplink selection preserves the surveyed footprint, native aspect and camera-specific culling",t=>{
  readyResources(t);assert.ok(tower);assert.equal(tower.kind,"roof");
  const zone=hadley.zones.find(z=>z.id==="lv426");
  assert.ok(zone.walls.some(([x,y,w,h])=>x===tower.x-tower.w/2&&y===tower.y-tower.h/2&&w===tower.w&&h===tower.h));
  for(const projection of ["topdown","three-quarter"]){
    const {ctx,calls,stack}=surface(),layout=uplinkLayout(tower,projection);
    setContextProjection(ctx,projection);ctx.scale(7,7*groundScale(projection));
    const before=JSON.stringify(tower);assert.equal(drawHadleyUplink(ctx,tower),true);assert.equal(JSON.stringify(tower),before);
    const draw=calls.find(c=>c.op==="drawImage");assert.ok(draw);
    close(draw.args[4]/draw.args[3],layout.entry.dimensions[1]/layout.entry.dimensions[0]);
    close(draw.matrix.a,7);close(draw.matrix.d,7);
    if(projection==="topdown"){assert.ok(layout.width<=tower.w&&layout.height<=tower.h);}
    assert.equal(stack.length,0);
  }
  const c={x:tower.x-20,y:tower.y-43,w:40,h:20};
  assert.ok(c.y+c.h<tower.y-tower.h/2,"the support rectangle is below the viewport");
  assert.equal(uplinkVisible(tower,c,"three-quarter"),true,"the upper structure is still visible");
  assert.equal(uplinkVisible(tower,c,"topdown"),false);
  assert.ok(sceneryFor(zone,c).props.includes(tower));
  assert.equal(uplinkVisible(tower,{x:0,y:0,w:40,h:20},"three-quarter"),false);
});

test("the actual Hadley scene depth-sorts the raised uplink against the player and retains fallback during loading",t=>{
  readyResources(t);const zone=hadley.zones.find(z=>z.id==="lv426"),entry=V155.prop_hadley_uplink__three_quarter,texture=loadIndividualSprite(entry.id).image;
  const marine={complete:true,naturalWidth:16,naturalHeight:16,width:16,height:16,id:"marine"};
  const roof={...marine,id:"roof"};
  const art={tiles:{wetScree:{}},props:{roof},patterns:new Map(),vehicles:{},creatures:{},marine:{legs:{idle:marine},torso:{unarmed:marine,m41a:marine,service_pistol:marine,tracker_read:marine}}};
  for(const [dy,loaded] of [[-13,true],[13,true],[-13,false]]){
    const s=beginWorld(hadley);s.zone=zone.id;s.player.x=tower.x+5;s.player.y=tower.y+dy;s.viewProjection="three-quarter";s.enemies=[];s.vehicles=[];
    texture.complete=loaded;const {ctx,calls,stack}=surface(),before=encodeWorld(s);
    drawScene(ctx,900,620,hadley,s,art,null);assert.equal(encodeWorld(s),before);assert.equal(stack.length,0);
    const towerIndex=calls.findIndex(c=>c.op==="drawImage"&&c.args[0]===texture),playerIndex=calls.findIndex(c=>c.op==="drawImage"&&c.args[0]===marine);
    assert.ok(playerIndex>=0);
    if(loaded){assert.ok(towerIndex>=0);assert.equal(playerIndex<towerIndex,dy<0);}
    else{assert.equal(towerIndex,-1);assert.ok(calls.some(c=>c.op==="drawImage"&&c.args[0]===roof));}
  }
  texture.complete=true;
});
