import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {hadley} from "./world-hadley.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {blocked} from "./world-engine.mjs";
import {materialCell,paintSurface,shoreline,drawWater,drawShore,drawDeck,drawBulkhead,
  deckTone,drawConduit,drawGate,drawFitting,drawRoad,padDetail} from "./world-materials.mjs";

const zones=[hadley,...otherWorlds].flatMap(w=>w.zones);
function paint(callback){
  const calls=[];
  let depth=0;
  const gradient=()=>({addColorStop(){}});
  const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},{
    get(target,key){
      return target[key]??((...args)=>{
        if(key==="save")depth++;
        if(key==="restore")assert.ok(--depth>=0);
        for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);
        calls.push([key,target.fillStyle,...args]);
      });
    }
  });
  callback(ctx);
  assert.equal(depth,0);
  return calls;
}

test("les quatre matériaux restent dans leurs cellules et refusent un atlas partiel",()=>{
  const spec=JSON.parse(readFileSync(new URL("../data/prototype-v142.json",import.meta.url)));
  const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
  assert.equal(hash(readFileSync(new URL("../data/prototype-v141.json",import.meta.url))),spec.previousRegistrySha256);
  const atlas=readFileSync(new URL("../assets/original/expedition/surfaces.webp",import.meta.url));
  assert.equal(hash(atlas),spec.atlas.sha256);
  assert.equal(atlas.length,spec.atlas.bytes);
  assert.equal(atlas.toString("ascii",8,12),"WEBP");
  for(const name of ["water","shale","manifold","walkway"])
    assert.deepEqual(materialCell(name),spec.atlas.sourceRects[name]);
  for(const im of [undefined,{complete:false},{complete:true,naturalWidth:1254,naturalHeight:627}])
    assert.equal(paintSurface({},im,"water",[0,0,1,1],3),false);
});

test("dix obstacles épousent les deux rives, sans écume entre plaques contiguës",()=>{
  const maps=zones.filter(z=>z.props.some(p=>p.kind==="water"));
  assert.deepEqual(maps.map(z=>z.id),["fury-coast","p4-valley"]);
  for(const z of maps){
    const before=JSON.stringify(z),coast=shoreline(z);
    assert.equal(coast,shoreline(z));
    assert.deepEqual(coast.bounds,z.walls.slice(0,5));
    assert.deepEqual([...coast.walls],coast.bounds);
    assert.equal(coast.edges.reduce((n,e)=>n+e.length,0),z.id==="fury-coast"?230+47+66:208+163);
    for(const {x,y,length,vertical,sign} of coast.edges){
      for(let d=.5;d<length;d++){
        const wet=side=>blocked(z,x+(vertical?sign*side:d),y+(vertical?d:sign*side),.01);
        assert.equal(wet(-.1),true);
        assert.equal(wet(.1),false);
      }
    }
    const c={x:0,y:0,w:z.w,h:z.h};
    const fallback=paint(g=>drawWater(g,null,coast,c));
    assert.equal(fallback.filter(([m])=>m==="fillRect").length,5);
    assert.notDeepEqual(paint(g=>drawShore(g,coast.edges,c,0)),paint(g=>drawShore(g,coast.edges,c,1)));
    assert.equal(JSON.stringify(z),before);
  }
  const pier=[1,0,10,5],unrelated={w:50,h:30,props:[{kind:"water",x:5,y:2.5,w:10,h:5}],walls:[pier]};
  assert.equal(shoreline(unrelated).walls.size,0);
});

test("lits, tables et caissons sont cadrés sans étirement ni légende d’export",()=>{
  const sizes={bunk:[216,386],bed:[245,398],table:[345,354],console:[370,337],pod:[416,315],cryopod:[416,315]};
  let count=0;
  for(const p of zones.flatMap(z=>z.props)){
    if(!sizes[p.kind])continue;
    const [naturalWidth,naturalHeight]=sizes[p.kind];
    const calls=paint(g=>assert.ok(drawFitting(g,p,{naturalWidth,naturalHeight})));
    const images=calls.filter(([m])=>m==="drawImage");
    assert.ok(images.length);
    for(const [,,,sx,sy,sw,sh,,,dw,dh] of images){
      assert.equal(sx+sy,0);
      assert.equal(sw,naturalWidth);
      assert.equal(sh,p.kind.endsWith("pod")?190:naturalHeight);
      assert.ok(Math.abs(dw/dh-sw/sh)<1e-8);
      const turned=calls.some(([m])=>m==="rotate");
      assert.ok((turned?dh:dw)<=p.w/images.length+1e-8);
      assert.ok((turned?dw:dh)<=p.h+1e-8);
    }
    count++;
  }
  assert.equal(count,84);
});

test("les sas verrouillés changent aussi de silhouette et pivotent avec la paroi",()=>{
  const zone={w:80,h:80},draw=(p,shut)=>paint(g=>drawGate(g,zone,p,shut));
  const open=draw({x:4,y:33},false),closed=draw({x:30,y:4},true);
  assert.ok(open.some(([key])=>key==="rotate"));
  assert.ok(!closed.some(([key])=>key==="rotate"));
  for(const [commands,color,count] of [[open,"#87efd6",0],[closed,"#ff8558",2]]){
    assert.equal(commands.filter(([m,c])=>m==="fillRect"&&c===color).length,2);
    assert.equal(commands.filter(([m,c])=>m==="fill"&&c==="#83452f").length,count);
  }
});

test("réseau, chaussées et ponts restent dessinables avant le chargement des textures",()=>{
  const seen={pipe:0,rail:0,shield:0,road:0};
  for(const z of zones){
    const c={x:0,y:0,w:z.w,h:z.h};
    for(const p of z.props){
      const type=p.kind==="rib"&&z.id==="lv426"?"shield":p.kind;
      if(type==="landingPad")paint(g=>padDetail(g,null,p,c));
      if(!Object.hasOwn(seen,type))continue;
      const box=[p.x-p.w/2,p.y-p.h/2,p.w,p.h];
      const calls=paint(g=>type==="road"?drawRoad(g,null,box):drawConduit(g,null,type,box));
      assert.ok(calls.some(([key])=>key==="fillRect"));
      assert.equal(calls.some(([key])=>key==="rotate"),p.h>p.w);
      seen[type]++;
    }
    if(!z.exterior&&!z.backdrop&&!z.hullEdges){
      paint(g=>drawDeck(g,null,z,c));
      for(const box of z.walls)paint(g=>drawBulkhead(g,null,box,deckTone(z)));
    }
  }
  assert.deepEqual(seen,{pipe:48,rail:4,shield:38,road:13});
});
