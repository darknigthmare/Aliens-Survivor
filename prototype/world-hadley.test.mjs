import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";

const surface = hadley.zones.find(zone => zone.exterior);
const bodyRadius = 0.43;

function clear(zone, x, y, radius) {
  return x > radius && x < zone.w-radius && y > radius && y < zone.h-radius &&
    zone.walls.every(([left, top, w, h]) => x < left-radius || x > left+w+radius ||
      y < top-radius || y > top+h+radius);
}

// Rectilinear free-space cells, split at every expanded wall edge, capture even narrow rooms.
// Filling the wall ranges directly keeps the 4 km outdoor survey inexpensive to check.
function reachable(zone, targets) {
  const walls=zone.walls.map(([x,y,w,h]) => [x-bodyRadius,y-bodyRadius,x+w+bodyRadius,y+h+bodyRadius]);
  function cuts(axis, limit) {
    const coordinates=walls.flatMap(wall => [wall[axis],wall[axis+2]]);
    return [...new Set([bodyRadius,limit-bodyRadius,...coordinates.filter(n=>n>bodyRadius && n<limit-bodyRadius)])].sort((a,b)=>a-b);
  }
  const xs=cuts(0,zone.w), ys=cuts(1,zone.h), cols=xs.length-1, rows=ys.length-1;
  const grid=new Uint8Array(cols*rows);
  for (const [x1,y1,x2,y2] of walls) {
    const left=xs.indexOf(Math.max(bodyRadius,x1)), right=xs.indexOf(Math.min(zone.w-bodyRadius,x2));
    const top=ys.indexOf(Math.max(bodyRadius,y1)), bottom=ys.indexOf(Math.min(zone.h-bodyRadius,y2));
    for(let y=top;y<bottom;y++) grid.fill(1,y*cols+left,y*cols+right);
  }
  function cell({x,y}) {
    return xs.findIndex((n,i)=>n<=x && x<xs[i+1])+cols*ys.findIndex((n,i)=>n<=y && y<ys[i+1]);
  }
  const queue=[cell(targets[0])];
  assert.equal(grid[queue[0]],0,zone.id);
  grid[queue[0]]=2;
  for (let i=0;i<queue.length;i++) {
    const k=queue[i], x=k%cols;
    for(const next of [x>0?k-1:-1, x+1<cols?k+1:-1, k-cols, k+cols]) {
      if(grid[next]===0){grid[next]=2;queue.push(next);}
    }
  }
  for(const target of targets) {
    assert.ok(clear(zone,target.x,target.y,bodyRadius),zone.id+" : "+JSON.stringify(target));
    assert.equal(grid[cell(target)],2,zone.id+" : "+JSON.stringify(target));
  }
}

test("Hadley is bidirectional and all portal ends, spawns and objectives are on reachable ground", () => {
  const visited=new Set([hadley.start.zone]);
  const queue=[hadley.start.zone];
  for(let n=0;n<queue.length;n++){
    const zone=hadley.zones.find(z=>z.id===queue[n]);
    for(const p of zone.portals){
      const dest=hadley.zones.find(z=>z.id===p.to);
      assert.ok(dest?.portals.some(back=>back.to===zone.id && back.x===p.exitX && back.y===p.exitY &&
        back.exitX===p.x && back.exitY===p.y),zone.id+" → "+p.to);
      if(!visited.has(dest.id)){visited.add(dest.id);queue.push(dest.id);}
    }
    const mission=[hadley.start,...hadley.vehicles,...hadley.objectives,hadley.extraction,hadley.operations.breaker,
      ...hadley.operations.vents.map(p=>({...p,zone:hadley.objectives[hadley.operations.objective].zone}))];
    reachable(zone,[...zone.portals,...zone.enemies,...mission.filter(p=>p.zone===zone.id)]);
  }
  assert.equal(visited.size,hadley.zones.length);
});

test("Hadley preserves the 2 km reference and two unobstructed routes for a full-size APC", () => {
  const center=surface.landmarks.find(p=>p.label==="Centre de la colonie · B");
  const processor=surface.landmarks.find(p=>p.label==="Processeur atmosphérique");
  assert.equal(Math.hypot(processor.x-center.x,processor.y-center.y),2000);
  const apc=hadley.vehicles.find(v=>v.kind==="apc");
  const start=[apc.x,apc.y];
  const trunk=[start,[1177,477],[1177,515],[1367,515],[1367,610]];
  const routes=[
    [...trunk,[1367,845],[1200,845],[1200,2604],[1251,2583]],
    [...trunk,[1660,615],[1960,627],[2260,617],[2510,599],[2850,548],[3100,539],[3310,610]]
  ];
  for(const route of routes) {
    for(let i=1;i<route.length;i++) {
      const [ax,ay]=route[i-1],[bx,by]=route[i];
      const samples=Math.ceil(Math.hypot(bx-ax,by-ay)*2);
      for(let n=0;n<=samples;n++){
        const t=n/samples;
        assert.ok(clear(surface,ax+(bx-ax)*t,ay+(by-ay)*t,5.8),String(route[i]));
      }
    }
  }
});
