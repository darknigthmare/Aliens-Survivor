import test from "node:test";
import assert from "node:assert/strict";
import {getZone,beginWorld,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {groundAt,poolAt,paintPools,contactTrail,drawTrails} from "./world-imprints.mjs";

const zone=getZone(hadley,"lv426"),field={zone,rain:.45};
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+" ≠ "+y);
function record(draw){
  const events=[];
  let depth=0;
  const ctx=new Proxy({},{
    get(target,key){
      return target[key]??((...args)=>{
        if(key==="save")depth++;
        if(key==="restore")assert.ok(--depth>=0);
        assert.ok(args.every(Number.isFinite),key);
        events.push([key,...args]);
      });
    }
  });
  draw(ctx);
  assert.equal(depth,0);
  return events;
}

test("les appuis sont à la même place et au même instant à 15, 30, 60 ou 120 images/s",()=>{
  function cross(hz){
    const p={x:1000,y:450};
    const marks=contactTrail(p,0,false,field);
    for(let i=1;i<=2*hz;i++){
      p.x=1000+i*6/hz;
      contactTrail(p,i/hz,false,field);
    }
    return marks;
  }
  const ref=cross(60);
  assert.equal(ref.length,11);
  for(const hz of [15,30,120]){
    const steps=cross(hz);
    assert.equal(steps.length,ref.length);
    steps.forEach((p,i)=>{
      for(const key of ["x","y","time","a","speed"])near(p[key],ref[i][key]);
      near(p.y,450+p.foot*.19);
      near(p.speed,6);
      if(i){
        near(p.x-steps[i-1].x,20/22);
        assert.equal(steps[i-1].foot,-p.foot);
      }
    });
  }
});

test("les essieux suivent le virage court, reculent et traversent deux sols distincts",()=>{
  const apron={exterior:true,props:[{kind:"road",x:0,y:1.75,w:12,h:1}]};
  const v={kind:"apc",x:0,y:0,heading:Math.PI-.03};
  const marks=contactTrail(v,0,false,{zone:apron});
  v.x=.9;v.heading=-Math.PI+.03;
  contactTrail(v,.1,false,{zone:apron});
  assert.equal(marks.length,2);
  const mid=marks[0];
  near(mid.a,Math.PI);
  near(mid.y,1.72);near(mid.other.y,-1.72);
  near(mid.x,.45+3.08);near(mid.x,mid.other.x);
  assert.equal(mid.ground,"pavement");
  assert.equal(mid.other.ground,"shale");
  contactTrail(v,.2,false,field);
  assert.equal(marks.length,0);
  v.x+=1;contactTrail(v,.3,false,field);
  assert.equal(marks.length,2);
  v.airborne=true;
  assert.equal(contactTrail(v,.4,false,field),undefined);
  assert.equal(contactTrail({kind:"dropship",x:1,y:2},0),undefined);
});

test("les flaques restent dans le monde au zoom et la matière est prise sous le pied",()=>{
  const p=poolAt(12,0);
  assert.equal(groundAt(zone,p.x,p.y),"water");
  assert.equal(groundAt({exterior:false},p.x,p.y),"dry");
  assert.equal(groundAt({exterior:true,theme:"planet",props:[]},p.x,p.y),"grass");
  const actor={kind:"loader",x:p.x-.8,y:p.y+.51};
  const marks=contactTrail(actor,0,false,{zone});
  actor.x+=.8;contactTrail(actor,.2,false,{zone});
  assert.equal(marks[0].ground,"water");
  assert.equal(marks[0].wet,1);
  const pools=scale=>record(ctx=>paintPools(ctx,{x:12,y:0,w:11,h:11,scale},{rain:.8,t:2}));
  const calls=pools(10);
  assert.ok(calls.some(([type,x,y])=>type==="ellipse"&&x===p.x&&y===p.y));
  assert.deepEqual(calls,pools(42));
  assert.deepEqual(pools(4),[]);
  contactTrail(actor,2.4,false,{zone});
  assert.equal(marks.length,1);
  contactTrail(actor,4.6,false,{zone});
  assert.equal(marks.length,0);
});

test("la piste respecte l’embarquement, le portage, les effets et la sauvegarde",()=>{
  const s=beginWorld(hadley),m=s.squad.members[0];
  const camera={x:985,y:437,w:35,h:20};
  m.recruited=true;
  const draw=(options={},transition=null)=>{
    const before=encodeWorld(s);
    const calls=record(ctx=>drawTrails(ctx,s,zone,camera,{rain:1,...options},transition));
    assert.deepEqual(encodeWorld(s),before);
    return calls;
  };
  assert.deepEqual(draw(),[]);
  s.player.x+=1;m.x+=1;s.time+=.2;
  const detailed=draw();
  assert.equal(detailed.filter(([k])=>k==="translate").length,2);
  assert.ok(detailed.some(([k])=>k==="stroke"));
  assert.deepEqual(draw(),detailed);
  const light=draw({light:true});
  assert.ok(light.some(([k])=>k==="fillRect"));
  assert.ok(!light.some(([k])=>k==="stroke"));
  s.stretcher.patient=m.id;
  assert.equal(draw().filter(([k])=>k==="translate").length,1);
  assert.deepEqual(draw({},{riders:new Set([m])}),[]);
  s.stretcher.patient=null;
  m.aboard=true;s.seat=0;
  s.player.x+=1;m.x+=1;s.time+=.2;
  assert.deepEqual(draw(),[]);
  m.aboard=false;s.seat=-1;draw();
  s.player.x+=1;m.x+=1;s.time+=.2;
  assert.ok(draw().length);
  assert.deepEqual(draw({reduced:true}),[]);
  assert.deepEqual(draw(),[]);
});
