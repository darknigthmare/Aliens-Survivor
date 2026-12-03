import test from "node:test";
import assert from "node:assert/strict";
import { center, create, equipWeapon, isEnemyConcealed } from "./core.mjs";
import { drawRadar, hasTracker } from "./radar.mjs";

const tracker = "weapon_motion_tracker";
const loadedViewer = {complete:true, naturalWidth:512};
const failedViewer = {complete:true, naturalWidth:0};

// Record only the bezel and filled circles from Canvas. Contacts are compared
// in display coordinates before the bezel's presentation scale is applied.
function render(run, viewer) {
  const images = [], contacts = [];
  let circle;
  const ctx = {
    canvas:{width:960}, save(){}, restore(){}, translate(){}, scale(){},
    beginPath(){ circle = undefined; }, stroke(){}, moveTo(){}, lineTo(){},
    drawImage(image){ images.push(image); },
    arc(x,y,radius){ circle = {x,y,radius}; },
    fill(){ if (circle.radius < 3) contacts.push([circle.x,circle.y]); }
  };
  drawRadar(ctx,run,viewer);
  return {images,contacts};
}

test("a loaded viewer appears for a primary or support tracker", () => {
  const primary = create(1,tracker);
  const secondary = create();
  assert(equipWeapon(secondary,"weapon_mines"));
  assert(equipWeapon(secondary,tracker));
  for (const run of [primary,secondary]) {
    assert(hasTracker(run));
    assert.deepEqual(render(run,loadedViewer).images,[loadedViewer]);
  }
});

test("an absent tracker or an unavailable viewer keeps the fallback radar operational", () => {
  const ordinary = create();
  assert(equipWeapon(ordinary,"weapon_mines"));
  assert.equal(hasTracker(ordinary),false);
  const equipped = create(2,tracker);
  for (const [run,viewer] of [[ordinary,loadedViewer],[equipped,failedViewer],
       [equipped,{complete:false,naturalWidth:512}]]) {
    run.enemies=[{type:"warrior",x:run.p.x+50,y:run.p.y+20}];
    assert.deepEqual(render(run,viewer),{images:[],contacts:[[5,2]]});
  }
});

test("the bezel and fallback agree on range, the scan boundary and vapor concealment", () => {
  const run = create(3,tracker);
  const mist = center(14,21);
  Object.assign(run.p,{x:mist.x-120,y:mist.y});
  run.enemies=[
    {type:"ori_coolant_stalker",...mist},
    {type:"warrior",x:run.p.x+580,y:run.p.y},
    {type:"elite",x:run.p.x,y:run.p.y+600},
    {type:"hugger",x:run.p.x+1180,y:run.p.y}
  ];
  run.radarRange=1180;
  run.radarUntil=101;
  for(const viewer of [loadedViewer,failedViewer]){
    run.tick=100;
    assert.deepEqual(render(run,viewer).contacts,[[6,0],[29,0],[0,30]]);
    run.tick=101;
    assert.deepEqual(render(run,viewer).contacts,[[58,0]]);
  }
});

test("the first two tracker ranks reveal a concealed contact only inside the active range",()=>{
  const run=create(7,tracker), contact=center(14,21);
  run.enemies=[{type:"ori_coolant_stalker",...contact}];
  Object.assign(run.p,{x:contact.x+512,y:contact.y});
  run.radarUntil=180;
  run.radarRange=500;
  assert.equal(isEnemyConcealed(run,run.enemies[0]),true);
  assert.equal(render(run,loadedViewer).contacts.length,0);
  run.radarRange=524;
  assert.equal(isEnemyConcealed(run,run.enemies[0]),false);
  assert.equal(render(run,loadedViewer).contacts.length,1);
});
