import test from "node:test";
import assert from "node:assert/strict";
import {drawVehicle,makeVehicle,VEHICLE_TYPES} from "./world-vehicles.mjs";
import {drawConvoyRoute} from "./world-convoy-art.mjs";
import {drawMedevac} from "./world-medevac-art.mjs";
import {drawWorksFloor} from "./world-works-art.mjs";

const camera={x:1000,y:430,w:120,h:60,scale:14};
const vehicle=kind=>makeVehicle({x:1020,y:451,heading:1.04,zone:"lv426",kind});
const art={apc:{complete:true,naturalWidth:768},dropship:{complete:true,naturalWidth:1024}};
function paint(render){
  const calls=[],stack=[];
  const gradient=()=>({addColorStop(){}});
  const ctx=new Proxy({globalAlpha:1,createLinearGradient:gradient,createRadialGradient:gradient},{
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

test("coques en chargement, deux profils propres, retour à la texture source sur huit caps",()=>{
  const profiles=[];
  for(const kind of ["apc","dropship"]){
    const v=vehicle(kind),k=VEHICLE_TYPES[kind];
    for(let i=0;i<8;i++){
      v.heading=i*Math.PI/4;
      const before=structuredClone(v);
      const reserved=paint(g=>drawVehicle(g,v,{}));
      assert.ok(reserved.some(([op,x,y])=>op==="scale"&&x===k.length&&y===k.width));
      assert.ok(!reserved.some(([op])=>op==="drawImage"));
      if(i===0)profiles.push(reserved.map(([op])=>op));
      const loaded=paint(g=>drawVehicle(g,v,art));
      assert.equal(loaded.find(([op])=>op==="rotate")[1],v.heading);
      assert.deepEqual(loaded.filter(([op])=>op==="drawImage"),
        [["drawImage",art[kind],-k.length/2,-k.width/2,k.length,k.width]]);
      assert.deepEqual(v,before);
    }
  }
  assert.notDeepEqual(...profiles);
});

test("roulement asservi au déplacement réel, poussée et tir fixes en effets réduits",()=>{
  const v=vehicle("apc");
  const draw=(time,reduced=false)=>paint(g=>drawVehicle(g,v,art,{time,reduced}));
  const treads=()=>draw(0).filter(([op])=>op==="lineTo");
  v.speed=3;v.heading=0;
  const stationary=treads();
  assert.ok(stationary.length);
  assert.deepEqual(treads(),stationary);
  v.x+=.1;
  assert.notDeepEqual(treads(),stationary);
  v.x-=.1;
  assert.deepEqual(treads(),stationary);
  const reduced=draw(0,true);
  v.speed=0;
  assert.deepEqual(draw(0,true),reduced);
  Object.assign(v,vehicle("dropship"),{airborne:true,flash:.095});
  const still=draw(0,true);
  assert.notDeepEqual(draw(0),draw(.2));
  v.flash=.05;
  assert.deepEqual(draw(.2,true),still);
});

test("quatre soufflantes en sens alterné, stabilisées en mouvement réduit et hors champ",()=>{
  const escort={x:1027,y:447,heading:.78,state:"close"};
  const s={time:1,zone:"lv426",convoy:{escort,points:[]}};
  const render=(reduced,c=camera)=>paint(g=>drawConvoyRoute(g,s,c,reduced));
  const before=structuredClone(s),hot=render(false),cold=render(true);
  for(const angle of [4.7,-4.7])
    assert.equal(hot.filter(([op,a])=>op==="rotate"&&a===angle).length,2);
  assert.deepEqual(s,before);
  s.time=1.8;
  assert.notDeepEqual(render(false),hot);
  assert.deepEqual(render(true),cold);
  assert.deepEqual(render(false,{...camera,x:0}),[]);
  escort.state="docked";
  assert.deepEqual(render(false),[]);
});

test("le groupe électrogène ne tourne qu’après la pose, le caisson reflète la stabilité réelle",()=>{
  const s={time:1,zone:"lv426",works:{index:1,phase:"ready"}};
  const floor=reduced=>paint(g=>drawWorksFloor(g,s,camera,reduced));
  const spins=cmd=>cmd.some(([op,r])=>op==="rotate"&&r===3.7);
  assert.ok(!spins(floor(false)));
  s.works.index=2;
  assert.ok(spins(floor(false)));
  assert.ok(!spins(floor(true)));
  for(const kind of ["apc","dropship"]){
    Object.assign(s,{vehicles:[vehicle(kind)],seat:0,medevac:{carrier:kind,elapsed:0},stretcher:{stability:100}});
    const monitor=()=>paint(g=>drawMedevac(g,s,camera,true));
    const full=monitor();
    s.stretcher.stability=20;
    const critical=monitor();
    assert.notDeepEqual(critical,full);
    s.medevac.elapsed=1.5;
    assert.ok(monitor().length>critical.length);
  }
});
