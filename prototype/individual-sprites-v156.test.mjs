import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {INDIVIDUAL_SPRITES as V156} from "./individual-sprite-registry-v156.mjs";
import {INDIVIDUAL_SPRITES as CURRENT,INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {createProjectionIndex,individualSpriteForView,individualSpriteDefinition,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";
import {spriteMissionPresence,spriteDestinationHref} from "./individual-sprite-missions-v151.mjs";
import {hadley} from "./world-hadley.mjs";
import {beginWorld,encodeWorld} from "./world-engine.mjs";
import {drawScene,sceneryFor} from "./world-render.mjs";
import {coolingTowerLayout,coolingTowerVisible,drawProcessorCooling,isProcessorCooling} from "./world-cooling-v156.mjs";

const manifest=JSON.parse(readFileSync(new URL("../data/individual-sprites-v156.json",import.meta.url),"utf8"));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function surface(width=900,height=620){
  const calls=[],stack=[],canvas={width,height};let matrix={a:1,b:0,c:0,d:1,e:0,f:0};
  function multiply(a,b,c,d,e,f){const m=matrix;matrix={a:m.a*a+m.c*b,b:m.b*a+m.d*b,c:m.a*c+m.c*d,d:m.b*c+m.d*d,e:m.a*e+m.c*f+m.e,f:m.b*e+m.d*f+m.f};}
  const ctx=new Proxy({canvas,calls,getTransform:()=>({...matrix}),
    save(){stack.push({...matrix});},restore(){assert.ok(stack.length);matrix=stack.pop();},
    translate(x,y){multiply(1,0,0,1,x,y);},scale(x,y){multiply(x,0,0,y,0,0);},
    rotate(a){multiply(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0);},
    setTransform(a,b,c,d,e,f){matrix=typeof a==="object"?{...a}:{a,b,c,d,e,f};},
    createPattern:()=>({setTransform(){}}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    measureText:text=>({width:String(text).length*7}),isContextLost:()=>false,
  },{get(target,key){return target[key]??((...args)=>{for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);calls.push({op:key,args,matrix:{...matrix}});});}});
  canvas.getContext=()=>ctx;return {ctx,calls,stack};
}
function readyResources(t){
  const previous=globalThis.Image;
  globalThis.Image=class {constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  for(const entry of manifest.entries)Object.assign(loadIndividualSprite(entry.id).image,{complete:true,naturalWidth:entry.dimensions[0],naturalHeight:entry.dimensions[1]});
}
const zone=hadley.zones.find(z=>z.id==="lv426"),processor=zone.props.find(isProcessorCooling);

test("state-specific variants never replace a generic camera projection, regardless of insertion order",()=>{
  const flight={id:"flight",subjectId:"ship",projection:"three-quarter"};
  const landed={id:"landed",subjectId:"ship",projection:"three-quarter",projectionDefault:false,landedOnly:true};
  for(const registry of [{flight,landed},{landed,flight}]){
    const resolve=createProjectionIndex(registry);
    assert.equal(resolve("ship","three-quarter"),"flight");
    assert.equal(resolve("ship","topdown"),null);
  }
  assert.equal(createProjectionIndex({landed})("ship","three-quarter"),null);
});

test("V156 preserves eleven historical batches, bytes and routes while exposing every delivered pose",()=>{
  const old=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)<156).flatMap(([,b])=>Object.values(b));
  assert.equal(old.length,193);assert.equal(Object.keys(V156).length,manifest.entries.length);
  for(const e of old)assert.equal(CURRENT[e.id],e);
  const baseline=JSON.parse(readFileSync(new URL("../docs/art/v155/runtime-audit-current.json",import.meta.url),"utf8"));
  for(const e of baseline.entries){
    const routes=spriteMissionPresence(CURRENT[e.id]).routes;
    if(e.id==="vehicle_ud4l__three_quarter_east"){
      // V157 corrects the east-heading description now that the opposite
      // flank exists; destination, access role and projection are retained.
      const identity=({note,...route})=>route;
      assert.deepEqual(routes.map(identity),e.routes.map(identity),e.id);
      assert.equal(routes[0].note,"Cheyenne pilotable depuis la plateforme : train rentré en vol, cap est ±7,5°. Les autres directions et la pose au sol utilisent leur pose dédiée ou le rendu dorsal.");
    }else assert.deepEqual(routes,e.routes,e.id);
  }
  for(const e of manifest.entries){
    assert.equal(individualSpriteDefinition(e.id),V156[e.id]);
    if(e.projectionDefault!==false)assert.equal(individualSpriteForView(e.subjectId,e.projection),V156[e.id]);
    else assert.notEqual(individualSpriteForView(e.subjectId,e.projection)?.id,e.id);
    const bytes=readFileSync(new URL("../"+e.path,import.meta.url));assert.equal(createHash("sha256").update(bytes).digest("hex"),e.sha256);
    const presence=spriteMissionPresence(V156[e.id]);assert.ok(presence.routes.length,e.id);
    for(const route of presence.routes)assert.ok(spriteDestinationHref(route,e.projection).endsWith("vue="+e.projection));
  }
  assert.equal(individualSpriteForView("vehicle_ud4l","three-quarter").id,"vehicle_ud4l__three_quarter_east");
});

test("cooling facade keeps the existing solid rectangle and both processor entrances",()=>{
  assert.ok(processor);assert.equal(processor.kind,"processor");assert.equal(processor.w,146);assert.equal(processor.h,120);
  assert.ok(zone.walls.some(([x,y,w,h])=>x===processor.x-73&&y===processor.y-60&&w===146&&h===120));
  assert.ok(zone.portals.some(p=>p.x===processor.x&&p.y===processor.y-65));
  assert.ok(zone.portals.some(p=>p.x===processor.x+78&&p.y===processor.y+37));
  assert.equal(zone.props.filter(isProcessorCooling).length,1);
  assert.equal(coolingTowerLayout(processor,"topdown"),null,"no unreferenced dedicated overhead is substituted");
});

test("cooling facade keeps its aspect, fixed anchor and upper silhouette when the footprint is outside the viewport",t=>{
  readyResources(t);const layout=coolingTowerLayout(processor,"three-quarter"),before=JSON.stringify(processor);
  const {ctx,calls,stack}=surface();setContextProjection(ctx,"three-quarter");ctx.scale(7,7*groundScale("three-quarter"));
  assert.equal(drawProcessorCooling(ctx,processor),true);assert.equal(JSON.stringify(processor),before);
  const draw=calls.find(c=>c.op==="drawImage");assert.ok(draw);
  close(draw.args[4]/draw.args[3],layout.entry.dimensions[1]/layout.entry.dimensions[0]);
  close(draw.matrix.a,7);close(draw.matrix.d,7);close(draw.matrix.e,layout.x*7);close(draw.matrix.f,layout.y*7*groundScale("three-quarter"));
  assert.equal(stack.length,0);
  const c={x:processor.x-20,y:layout.bounds.y+2,w:40,h:8};
  assert.ok(c.y+c.h<processor.y-processor.h/2);
  assert.equal(coolingTowerVisible(processor,c),true);assert.ok(sceneryFor(zone,c).props.includes(processor));
  assert.equal(coolingTowerVisible(processor,{x:0,y:0,w:40,h:20}),false);
  setContextProjection(ctx,"topdown");assert.equal(drawProcessorCooling(ctx,processor),false);
});

test("actual Hadley rendering sorts the facade around actors, retains the roof on loading failure and does not change saves",t=>{
  readyResources(t);const entry=V156.prop_aps_cooling_tower__three_quarter,resource=loadIndividualSprite(entry.id),texture=resource.image;
  const marine={complete:true,naturalWidth:16,naturalHeight:16,width:16,height:16,id:"marine"},roof={...marine,id:"processor"};
  const art={tiles:{wetScree:{}},props:{processor:roof},patterns:new Map(),vehicles:{},creatures:{},marine:{legs:{idle:marine},torso:{unarmed:marine,m41a:marine,service_pistol:marine,tracker_read:marine}}};
  for(const [dy,projection,loaded,failed] of [[-65,"three-quarter",true,false],[65,"three-quarter",true,false],[-65,"topdown",true,false],[-65,"three-quarter",false,false],[-65,"three-quarter",true,true]]){
    const s=beginWorld(hadley);s.zone=zone.id;s.player.x=processor.x;s.player.y=processor.y+dy;s.viewProjection=projection;s.enemies=[];s.vehicles=[];
    texture.complete=loaded;resource.failed=failed;const {ctx,calls,stack}=surface(),before=encodeWorld(s);
    drawScene(ctx,900,620,hadley,s,art,null);assert.equal(encodeWorld(s),before);assert.equal(stack.length,0);
    const towerIndex=calls.findIndex(c=>c.op==="drawImage"&&c.args[0]===texture),playerIndex=calls.findIndex(c=>c.op==="drawImage"&&c.args[0]===marine);
    assert.ok(playerIndex>=0);assert.ok(calls.some(c=>c.op==="drawImage"&&c.args[0]===roof));
    if(projection==="three-quarter"&&loaded&&!failed){assert.ok(towerIndex>=0);assert.equal(playerIndex<towerIndex,dy<0);}
    else assert.equal(towerIndex,-1);
  }
  texture.complete=true;resource.failed=false;
});
