import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {beginWorld,encodeWorld,interact,stepWorld} from "./world-engine.mjs";
import {drawFreight,drawHold} from "./world-freight-art.mjs";
import {drawVehicle} from "./world-vehicles.mjs";
import {heldCrate} from "./world-freight.mjs";

// Canvas command checks complement, but cannot replace, review at game scale.
function paint(render){
  const calls=[],stack=[];
  const gradient=()=>({addColorStop(){}});
  const ctx=new Proxy({globalAlpha:1,measureText:t=>({width:t.length*6}),
    createLinearGradient:gradient,createRadialGradient:gradient},{
    get(target,key){
      return target[key]??((...args)=>{
        if(key==="save")stack.push(target.globalAlpha);
        if(key==="restore")target.globalAlpha=stack.pop();
        assert.ok(Number.isFinite(target.globalAlpha));
        for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);
        calls.push([key,...args]);
      });
    }
  });
  render(ctx);
  assert.equal(stack.length,0);
  return calls;
}
const labels=calls=>calls.filter(c=>c[0]==="fillText").map(c=>c[1]);

test("Bobines au sol puis soulevées, identité, mouvements réduits et huit orientations",()=>{
  const s=beginWorld(hadley),v=s.vehicles[s.seat=2];
  const camera={x:999,y:460,w:16,h:9,scale:14};
  Object.assign(v,{x:1006.5,y:461.5,heading:Math.PI/2});
  const lane=reduced=>paint(ctx=>drawFreight(ctx,hadley,s,camera,null,reduced));
  const fixed=lane(true),before=lane(false);
  assert.deepEqual(labels(before),["1","2","3"]);
  s.time+=.5;
  assert.notDeepEqual(lane(false),before);
  assert.deepEqual(lane(true),fixed);
  interact(hadley,s);
  assert.deepEqual(labels(lane(false)),["1","3"]);
  const draw=reduced=>paint(ctx=>drawVehicle(ctx,v,{},{occupied:true,held:heldCrate(s),reduced}));
  for(let i=0;i<8;i++){
    v.heading=i*Math.PI/4;
    const snapshot=encodeWorld(s),calls=draw(false);
    assert.deepEqual(labels(calls),["2"]);
    assert.equal(calls.find(c=>c[0]==="rotate")[1],v.heading);
    assert.equal(encodeWorld(s),snapshot);
  }
  const grip=draw(false),still=draw(true);
  v.flash=0;
  assert.notDeepEqual(draw(false),grip);
  assert.deepEqual(draw(true),still);
});

test("Une seule représentation de la caisse embarquée, repère de soute lisible à distance",()=>{
  const s=beginWorld(hadley),[apc,ship,v]=s.vehicles;
  const camera={x:970,y:425,w:65,h:44,scale:22};
  const hold=t=>labels(paint(ctx=>drawHold(ctx,s,t,camera,true)));
  const floor=()=>labels(paint(ctx=>drawFreight(ctx,hadley,s,camera,null,true)));
  assert.deepEqual(hold(apc),[]);assert.ok(floor().includes("A"));
  s.seat=2;interact(hadley,s);
  Object.assign(v,{y:449.3,heading:-Math.PI/2});
  stepWorld(hadley,s,{},1/60);
  assert.deepEqual(hold(apc),["SOUTE"]);
  interact(hadley,s);
  assert.ok(!floor().includes("A"));
  s.seat=-1;
  assert.deepEqual(hold(apc),["SOUTE A"]);
  assert.deepEqual(hold(ship),[]);
});
