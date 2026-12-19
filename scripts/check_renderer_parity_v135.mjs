// Run in a checkout with the v1.34 commit and @napi-rs/canvas available to Node.
// node scripts/check_renderer_parity_v135.mjs > data/renderer-parity.v135.json
// Each pair draws the same live simulation snapshot. No game files are checked out or modified.
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {promisify} from "node:util";
import {benchRun,immortal} from "../prototype/density-bench.mjs";
import {step,isEnemyConcealed} from "../prototype/core.mjs";
import {ROSTER} from "../prototype/franchise-roster.mjs";
import {drawFranchiseEnemy} from "../prototype/franchise-art.mjs";
import {enemyInView} from "../prototype/render-bounds.mjs";

const require=createRequire(import.meta.url);
const {createCanvas}=require("@napi-rs/canvas");
const root=new URL("../",import.meta.url);
const baseline="e401780686282119e59e4a32c0c1ad5a8745510e";
async function reference(name){
  const {stdout}=await promisify(execFile)("git",["show",baseline+":prototype/"+name],{cwd:root});
  // Use the two old drawing modules with the same shared roster and helpers.
  const source=stdout.replaceAll('from "./','from "'+new URL("prototype/",root).href);
  return import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
}
const oldBounds=await reference("render-bounds.mjs");
const oldArt=await reference("franchise-art.mjs");
const rows=[];

function raster(run,viewport,before){
  const {width,height,x,y}=viewport;
  const ctx=createCanvas(width,height).getContext("2d");
  ctx.translate(-x,-y);
  const inView=before?oldBounds.enemyInView:enemyInView;
  const draw=before?oldArt.drawFranchiseEnemy:drawFranchiseEnemy;
  let submissions=0;
  for(const enemy of run.enemies){
    if(!inView(enemy,x,y,width,height))continue;
    const hidden=(before||enemy.cloak)&&isEnemyConcealed(run,enemy);
    if(hidden)ctx.globalAlpha=.42;
    assert.ok(draw(ctx,enemy,run.p,run.tick),enemy.type);
    submissions++;
    if(hidden)ctx.globalAlpha=1;
  }
  return {rgba:ctx.getImageData(0,0,width,height).data,submissions};
}

function compare(run,fixture,viewport){
  const before=raster(run,viewport,true),after=raster(run,viewport,false);
  let changedChannels=0;
  for(let i=0;i<before.rgba.length;i++)if(before.rgba[i]!==after.rgba[i])changedChannels++;
  assert.equal(changedChannels,0,fixture+" at tick "+run.tick);
  assert.ok(after.submissions>0&&after.submissions<=before.submissions);
  rows.push({fixture,tick:run.tick,viewport,actors:run.enemies.length,
    previousSubmissions:before.submissions,currentSubmissions:after.submissions,changedChannels,
    identicalRgbaSha256:createHash("sha256").update(after.rgba).digest("hex")});
}

for(const count of [260,500,1500]){
  const run=benchRun(count,{franchise:true});
  assert.equal(run.enemies.length,count);
  for(const target of [0,90,240]){
    for(let i=run.tick;i<target;i++){
      immortal(run);
      if(run.state==="upgrade")run.state="run";
      step(run,{});
    }
    assert.equal(run.tick,target);
    for(const [width,height] of [[882,620],[324,470]]){
      compare(run,"density_"+count,{width,height,x:Math.max(0,run.p.x-width/2),y:Math.max(0,run.p.y-height/2)});
    }
  }
}

// Inspect the whole procedural roster at fixed headings, including alternating windups.
for(const tick of [0,17,99]){
  const run=benchRun(0);
  run.tick=tick;
  run.p.x=run.p.y=500;
  for(const [index,entry] of ROSTER.entries())for(let n=0;n<16;n++){
    run.enemies.push({...entry,type:entry.id,id:index*16+n,x:65+130*n,y:65+130*index,
      rTicks:3,rAngle:n*Math.PI/8,rWindup:n%2});
  }
  compare(run,"roster_16_headings",{x:0,y:0,width:2100,height:ROSTER.length*130});
}

assert.ok(rows.some(row=>row.currentSubmissions<row.previousSubmissions));
console.log(JSON.stringify({version:"1.35",baseline,node:process.version,
  canvas:"@napi-rs/canvas "+require("@napi-rs/canvas/package.json").version,
  scope:"Franchise enemy layer on transparent Canvas, procedural fallback, shadows, concealment, rings and windups. Both renderers use identical current game snapshots.",
  limits:"No decoded sprites, DOM, terrain, other enemy families, timing or browser certification.",
  rows},null,2));
