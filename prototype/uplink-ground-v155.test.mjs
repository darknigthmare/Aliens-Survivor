import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {beginWorld,blocked,encodeWorld} from "./world-engine.mjs";
import {drawScene,drawChart} from "./world-render.mjs";
import {individualSpriteForView,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {isHadleyUplink} from "./world-uplink-v155.mjs";

function surface(width=900,height=620){
  const calls=[],canvas={width,height};let depth=0;
  const ctx=new Proxy({canvas,save(){depth++;},restore(){assert.ok(depth>0);depth--;},
    getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),
    createPattern:()=>({setTransform(){}}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    measureText:text=>({width:String(text).length*7}),isContextLost:()=>false,
  },{get(target,key){return target[key]??((...args)=>{calls.push({op:key,args});});}});
  canvas.getContext=()=>ctx;
  return {ctx,calls,balanced:()=>assert.equal(depth,0)};
}
const sameRect=(a,b)=>a.length===4&&a.every((n,i)=>n===b[i]);
const wallPaints=(calls,rect)=>calls.filter(c=>(c.op==="fillRect"||c.op==="strokeRect")&&sameRect(c.args,rect));

for(const projection of ["topdown","three-quarter"])test("the uplink hides only its painted wall when ready in "+projection+", preserving collision, chart and loading fallback",t=>{
  const previous=globalThis.Image;
  globalThis.Image=class {constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  const original=hadley.zones.find(z=>z.id==="lv426"),tower=original.props.find(isHadleyUplink);
  const rect=original.walls.find(r=>sameRect(r,[tower.x-tower.w/2,tower.y-tower.h/2,tower.w,tower.h]));
  assert.ok(rect);
  // A separate nearby solid proves that the presentation exception is exact.
  const neighbor=[tower.x+15,tower.y-15,4,4],zone={...original,walls:[...original.walls,neighbor]};
  const world={...hadley,zones:hadley.zones.map(z=>z.id===zone.id?zone:z)};
  const s=beginWorld(world);s.viewProjection=projection;s.zone=zone.id;
  s.player.x=tower.x+5;s.player.y=tower.y-13;s.enemies=[];s.vehicles=[];
  const entry=individualSpriteForView("prop_hadley_uplink",projection),texture=loadIndividualSprite(entry.id).image;
  Object.assign(texture,{naturalWidth:entry.dimensions[0],naturalHeight:entry.dimensions[1]});
  const marine={complete:true,naturalWidth:16,naturalHeight:16,width:16,height:16,id:"marine"},roof={...marine,id:"roof"};
  const art={tiles:{wetScree:{}},props:{roof},patterns:new Map(),vehicles:{},creatures:{},marine:{legs:{idle:marine},torso:{unarmed:marine,m41a:marine,service_pistol:marine,tracker_read:marine}}};
  const before=encodeWorld(s),geometry=JSON.stringify(zone.walls);let chart;
  for(const loaded of [false,true,false]){
    texture.complete=loaded;
    const frame=surface();drawScene(frame.ctx,900,620,world,s,art,null);frame.balanced();
    assert.equal(wallPaints(frame.calls,rect).length,loaded?0:2,"only the tower's generic fill and outline disappear after its PNG loads");
    assert.equal(wallPaints(frame.calls,neighbor).length,2,"unrelated walls retain both fill and outline");
    const dedicated=frame.calls.filter(c=>c.op==="drawImage"&&c.args[0]===texture);
    assert.equal(dedicated.length,loaded?1:0);
    if(!loaded)assert.ok(frame.calls.some(c=>c.op==="drawImage"&&c.args[0]===roof),"historical roof fallback remains visible");
    assert.equal(blocked(zone,tower.x,tower.y),true);assert.equal(blocked(zone,s.player.x,s.player.y),false);
    assert.equal(JSON.stringify(zone.walls),geometry);assert.equal(encodeWorld(s),before);
    const map=surface(360,300);drawChart(map.ctx,360,300,world,s,zone,null);map.balanced();
    const current=JSON.stringify(map.calls);
    if(chart!==undefined)assert.equal(current,chart,"chart does not depend on image readiness");
    chart=current;
  }
});
