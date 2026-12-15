import test from "node:test";
import assert from "node:assert/strict";
import {drawPassenger,drawCivilians} from "./world-civilian-art.mjs";
import {beginWorld,getZone,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";

const requests=[];
function paint(render){
  const calls=[];
  let depth=0;
  const ctx=new Proxy({globalAlpha:1},{
    get(target,key){return target[key]??((...args)=>{
      if(key==="save")depth++;
      if(key==="restore")assert.ok(--depth>=0,"balanced canvas state");
      for(const value of args)if(typeof value==="number")assert.ok(Number.isFinite(value),key);
      calls.push([key,...args]);
    });}
  });
  render(ctx);assert.equal(depth,0);
  return calls;
}
const textures=calls=>calls.filter(([op])=>op==="drawImage");

test("expedition civilian exports keep loading/error and down-state fallbacks, including passenger rendering",t=>{
  const previous=globalThis.Image;
  globalThis.Image=class {
    constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;requests.push(this);}
  };
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  for(const id of ["mina","ivo","elio","sora"]){
    const civilian=Object.freeze({id,state:"escorted",heading:0,stride:0,moving:false,hp:48,maxHp:48});
    const before=JSON.stringify(civilian);
    const render=(person=civilian)=>paint(ctx=>drawPassenger(ctx,person,.7,12));
    assert.equal(textures(render()).length,0,"pending art retains original workwear");
    const frame=requests.at(-1);
    assert.ok(String(frame.src).endsWith(`/world_civilian_${id}.png`),id);
    Object.assign(frame,{complete:true,naturalWidth:1254,naturalHeight:1254});
    const painted=textures(render());
    assert.equal(painted.length,1,id);
    assert.equal(painted[0][1],frame);
    assert.deepEqual(painted[0].slice(2),[-1.3,-1.3,2.6,2.6],"world metres, not survival pixels");
    const down=Object.freeze({...civilian,state:"down",hp:0});
    assert.equal(textures(render(down)).length,0,"standing export cannot masquerade as a down pose");
    assert.equal(JSON.stringify(civilian),before,"boarding paint leaves movement and save state intact");
  }
  requests.at(-1).onerror();
  assert.equal(textures(paint(ctx=>drawPassenger(ctx,{id:"sora",state:"escorted",hp:48,maxHp:48},0,0))).length,0);
});

test("civilian visibility, down marker, health bar and boarding handoff stay attached to the original rescue states",t=>{
  const previous=globalThis.Image;
  globalThis.Image=class {constructor(){this.complete=true;this.naturalWidth=1254;this.naturalHeight=1254;}};
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  const s=beginWorld(hadley),c=s.civilians[0],zone=getZone(hadley,c.zone);
  Object.assign(s.player,{x:c.x+1,y:c.y});
  const camera={x:c.x-7,y:c.y-7,w:14,h:14,scale:22};
  const render=transition=>paint(ctx=>drawCivilians(ctx,hadley,s,zone,camera,true,transition));
  assert.equal(textures(render()).length,0,"an unread beacon cannot reveal the person sprite");
  c.state="located";
  const initial=encodeWorld(s),located=render();
  assert.equal(textures(located).length,1);
  assert.equal(encodeWorld(s),initial,"rendering cannot change rescue state or coordinates");
  c.state="escorted";c.hp=24;
  const hurt=render();
  assert.equal(textures(hurt).length,1);
  assert.ok(hurt.some(([op,x,y,w,h])=>op==="fillRect"&&x===-9&&y===-11&&w===18&&h===4),"health bar retained");
  assert.equal(textures(render({riders:new Set([c])})).length,0,"boarding renderer owns the moving passenger once");
  c.state="down";c.hp=0;
  const down=render();
  assert.equal(textures(down).length,0);
  assert.ok(down.some(([op,x,y,w,h])=>op==="fillRect"&&x===-1&&y===-5&&w===2&&h===6),"down rescue exclamation retained");
  c.state="evacuated";
  assert.equal(textures(render()).length,0);
});
