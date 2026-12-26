import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {blocked,clearSight} from "./world-engine.mjs";
import {walk} from "./world-squad.mjs";
import {stretcherAlignment} from "./world-stretcher.mjs";
import {drawDeck,drawBulkhead,deckTone} from "./world-materials.mjs";
import {drawRoomDeck,drawRoomWall} from "./world-room-art.mjs";

const rooms=hadley.zones.filter(z=>["block-a","block-b","block-d","operations"].includes(z.id));
const foundry=otherWorlds.flatMap(w=>w.zones).find(z=>z.id==="fury-foundry");

function paint(run){
  let depth=0;
  const calls=[];
  const ctx=new Proxy({},{
    get(target,key){
      return target[key]??((...args)=>{
        if(key==="save")depth++;
        if(key==="restore")assert.ok(--depth>=0);
        for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);
        calls.push([key,target.fillStyle,...args]);
        if(key==="createRadialGradient")return {addColorStop(){}};
      });
    }
  });
  run(ctx);
  assert.equal(depth,0);
  return calls;
}

test("les équipements intégrés s’arrêtent aux bords des sections de mur",()=>{
  for(const z of [...rooms,foundry]){
    const before=JSON.stringify(z);
    const c={x:0,y:0,w:z.w,h:z.h};
    const deck=paint(g=>drawDeck(g,null,z,c));
    assert.ok(deck.some(([key])=>key==="createRadialGradient"));
    for(const box of z.walls){
      const [, ,w,h]=box;
      const wall=paint(g=>drawBulkhead(g,null,box,deckTone(z),z.id));
      const clip=wall.findIndex(([key])=>key==="clip");
      if(Math.max(w,h)<4)continue;
      assert.ok(clip>0);
      assert.deepEqual(wall[clip-1].slice(2),[0,0,Math.max(w,h),Math.min(w,h)]);
    }
    assert.equal(JSON.stringify(z),before);
  }
  for(const id of ["block-c","hive","nostromo-a","service"]){
    assert.deepEqual(paint(g=>drawRoomWall(g,id,12,4)),[]);
    assert.deepEqual(paint(g=>drawRoomDeck(g,{id})),[]);
  }
});

test("lumières et accessoires suivent les ancrages et restent dans la zone visible",()=>{
  const shell=rooms.find(z=>z.id==="block-a");
  const render=(z,c)=>paint(g=>drawRoomDeck(g,z,c,()=>{}));
  const view={x:0,y:0,w:shell.w,h:shell.h};
  const mats=render(shell,view);
  assert.ok(mats.some(([m,t])=>m==="fillRect"&&t==="#65483591"));
  assert.ok(mats.some(([m,t])=>m==="fillRect"&&t==="#48596391"));
  const surgery=rooms.find(z=>z.id==="operations");
  const lights=render(surgery,{...view,w:surgery.w,h:surgery.h});
  // One common tiled platform around the adjacent surgical table and bed.
  assert.equal(lights.filter(([m,t])=>m==="fillRect"&&t==="#77a4a04a").length,2);
  assert.ok(!render(shell,{x:135,y:230,w:15,h:24}).some(([m])=>m==="fillRect"));
  const tank=render(foundry,{x:67,y:25,w:1,h:1});
  assert.ok(tank.some(([m,,x,y])=>m==="lineTo"&&x===2&&y===14));
});

// Only a clearance check. Evacuation itself takes place outdoors on LV-426.
function route(z,x,y,u,v){
  const member={x,y,stride:0},target={x:u,y:v},label=[z.id,x,y,u,v].join("/");
  assert.ok(clearSight(z,member,target),label);
  for(let i=0;i<650;i++){
    assert.ok(!blocked(z,member.x,member.y),label);
    assert.ok(stretcherAlignment({vehicles:[]},z,member,true),label);
    if(Math.hypot(member.x-u,member.y-v)<.1)return;
    walk(z,member,target,4,1/30);
    assert.ok(member.moving,label);
  }
  assert.fail(label);
}

test("les ouvertures du bloc et les sept axes de fonderie gardent leur visibilité et leur dégagement",()=>{
  let gaps=0;
  for(const z of rooms){
    // Consecutive sections from blockPlan end on either side of a doorway.
    for(const [x,y,w,h] of z.walls){
      for(const [a,b] of z.walls){
        if(w===.68&&a===x&&Math.abs(b-y-h-3)<1e-6){
          route(z,x-1,y+h+1.5,x+w+1,y+h+1.5);gaps++;
        }
        if(h===.68&&b===y&&Math.abs(a-x-w-2.4)<1e-6){
          route(z,x+w+1.2,y-1,x+w+1.2,y+h+1);gaps++;
        }
      }
    }
  }
  assert.equal(gaps,44);
  for(const [x,y,u,v] of [[6,22.5,68,22.5],[23,8.5,53,8.5],[23,36.5,53,36.5],
    [23,8.5,23,36.5],[53,8.5,53,36.5],[53,12.5,66,12.5],[66,12.5,66,26]])
    route(foundry,x,y,u,v);
  for(const z of [...rooms,foundry])for(const door of z.portals){
    assert.ok(!blocked(z,door.x,door.y));
    assert.ok(stretcherAlignment({vehicles:[]},z,door,true));
  }
});
