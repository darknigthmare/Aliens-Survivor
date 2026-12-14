// Preuve native du vrai drawScene : scènes déclarées, pas une session navigateur.
import {createRequire} from "node:module";
import {writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),pending=[];
globalThis.Image=class extends NativeImage{
  addEventListener(type,listener){if(type==="load")(this.loadListeners??=[]).push(listener);}
  get src(){return this.requestedSource;}
  set src(value){
    this.requestedSource=String(value);
    pending.push(new Promise((resolve,reject)=>{
      this.onload=()=>{this.decode().then(()=>{for(const listener of this.loadListeners??[])listener();resolve();},reject);};
      this.onerror=reject;
    }));
    super.src=value instanceof URL?fileURLToPath(value):value;
  }
};
globalThis.DOMMatrix=DOMMatrix;
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h);}};
globalThis.document={hidden:false,hasFocus:()=>true,createElement:type=>{
  if(type==="canvas")return createCanvas(1,1);throw Error("Unsupported element "+type);
}};
let reduced=false;
globalThis.localStorage={getItem:key=>key==="as-reduced-fx"?(reduced?"1":"0"):key==="as-volume"?"0":null};
const mod=name=>import(pathToFileURL(root+"prototype/"+name));
const {hadley}=await mod("world-hadley.mjs");
const {beginWorld,getZone,encodeWorld}=await mod("world-engine.mjs");
const {loadWorldArt,drawScene}=await mod("world-render.mjs");
const {refreshFieldSettings}=await mod("field-audio.mjs");
const {weatherMix}=await mod("world-space-audio.mjs");
const {hadleyWeather}=await mod("world-atmosphere.mjs");
const {drawHadleyRain}=await mod("field-fx.mjs");
const {groundScale}=await mod("mission-projection.mjs");
const art=loadWorldArt(hadley);
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();
const modes=["topdown","three-quarter"],specs=[];
for(const projection of modes)for(const time of [0,80])specs.push({projection,time,label:(projection==="topdown"?"Zénithale":"Trois quarts")+" · "+(time?"front pluvieux":"accalmie")});
for(const projection of modes)specs.push({projection,time:80,flight:true,label:"Souffle du Cheyenne · "+(projection==="topdown"?"zénithale":"trois quarts")});
specs.push({projection:"three-quarter",time:80,interior:true,label:"Opérations · intérieur sec"});
specs.push({projection:"three-quarter",time:80,reduced:true,label:"Trois quarts · effets réduits"});
const width=720,height=430,stride=750,row=492;
const board=createCanvas(stride*2,106+row*4),g=board.getContext("2d");
g.fillStyle="#10191d";g.fillRect(0,0,board.width,board.height);g.fillStyle="#dcebdc";g.font="bold 26px sans-serif";
g.fillText("V155 · Météo, souffle et perspectives",24,38);g.font="15px sans-serif";g.fillStyle="#a9bfb7";
g.fillText("Vrai moteur Expédition · scènes de contrôle · atmosphère et audio ORI · aucune capture de film distribuée",24,66);
const checks=[];
for(const [i,spec] of specs.entries()){
  const s=beginWorld(hadley);s.time=spec.time;s.viewProjection=spec.projection;
  if(spec.flight){
    s.seat=s.vehicles.findIndex(v=>v.kind==="dropship");s.vehicles[s.seat].airborne=true;
    s.vehicles[s.seat].heading=0;
  }
  if(spec.interior){s.zone="operations";Object.assign(s.player,{x:53,y:82});}
  reduced=!!spec.reduced;refreshFieldSettings(true);
  const canvas=createCanvas(width,height),ctx=canvas.getContext("2d");
  drawScene(ctx,width,height,hadley,s,art,null);await decoded();
  const before=encodeWorld(s);let rainStrokes=0,rawStyle,stack=[];
  const cheyenneDraws=[];
  const tracer=new Proxy(ctx,{
    set(target,key,value){if(key==="strokeStyle")rawStyle=value;target[key]=value;return true;},
    get(target,key){
      if(key==="save")return()=>{stack.push(rawStyle);target.save();};
      if(key==="restore")return()=>{rawStyle=stack.pop();target.restore();};
      if(key==="stroke")return()=>{if(String(rawStyle).startsWith("rgba(190,218,220,"))rainStrokes++;target.stroke();};
      if(key==="drawImage")return(...args)=>{
        if(args[0]===art.vehicles.dropshipThreeQuarter){
          const [x,y,w,h]=args.slice(-4),m=target.getTransform();
          const corners=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([u,v])=>({x:m.a*u+m.c*v+m.e,y:m.b*u+m.d*v+m.f}));
          const bounds={left:Math.min(...corners.map(p=>p.x)),right:Math.max(...corners.map(p=>p.x)),top:Math.min(...corners.map(p=>p.y)),bottom:Math.max(...corners.map(p=>p.y))};
          assert.ok(bounds.left>=0&&bounds.top>=0&&bounds.right<=width&&bounds.bottom<=height);
          cheyenneDraws.push({path:fileURLToPath(new URL(String(args[0].src))).replace(root,""),bounds,fullPngCanvasInsideViewport:true});
        }
        return target.drawImage(...args);
      };
      const value=target[key];return typeof value==="function"?value.bind(target):value;
    }
  });
  const camera=drawScene(tracer,width,height,hadley,s,art,null);
  assert.equal(encodeWorld(s),before);assert.equal(stack.length,0);
  assert.equal(rainStrokes,spec.interior||spec.reduced?0:2);
  assert.equal(cheyenneDraws.length,spec.flight&&spec.projection==="three-quarter"?1:0,
    "Le nouveau Cheyenne doit être réellement dessiné en vol trois quarts est seulement");
  const sky=hadleyWeather(s.time,reduced),mix=weatherMix(s,getZone(hadley,s.zone),sky);
  if(spec.interior)assert.deepEqual(mix,{wind:0,rain:0,wash:0,pan:0});
  if(spec.flight)assert.ok(mix.wash>0);
  const x=(i%2)*stride+15,y=106+Math.floor(i/2)*row;
  g.fillStyle="#dcebdc";g.font="bold 17px sans-serif";g.fillText(spec.label,x+5,y+21);
  g.drawImage(canvas,x,y+34);g.fillStyle="#a9bfb7";g.font="13px monospace";
  g.fillText(`t=${s.time}s · pluie=${sky.rain.toFixed(2)} · zoom=${camera.scale.toFixed(2)} · couches=${rainStrokes}`,x+5,y+height+54);
  checks.push({...spec,zone:s.zone,camera,rainStrokes,mix,cheyenneDraws,saveUnchanged:true});
}
// Différence réelle de la pluie seule : la projection ne change plus les
// pixels des gouttes aériennes. Les impacts sont coupés par une pluie faible.
reduced=false;refreshFieldSettings(true);
function layer(projection){
  const verticalScale=groundScale(projection),canvas=createCanvas(660,380),ctx=canvas.getContext("2d");
  ctx.scale(14,14*verticalScale);
  drawHadleyRain(ctx,{x:0,y:0,w:660/14,h:380/(14*verticalScale),scale:14,verticalScale},31,
    {...hadleyWeather(31),rain:.4});
  return ctx.getImageData(0,0,660,380).data;
}
const top=layer("topdown"),oblique=layer("three-quarter");let changed=0;
for(let i=0;i<top.length;i++)if(top[i]!==oblique[i])changed++;
assert.equal(changed,0);
const out=root+"docs/art/v155/";mkdirSync(out,{recursive:true});
writeFileSync(out+"weather-runtime.png",board.toBuffer("image/png"));
const report={version:155,method:"Actual drawScene on @napi-rs/canvas; actual terrain, sprite loading and weather modules.",
  stateFixtures:"beginWorld(hadley), clock 0/80s; flight toggled on existing dropship; interior at existing Operations portal 53,82; no physics advanced.",
  dimensions:[board.width,board.height],checks,rainAirbornePixelChannelsChangedBetweenViews:changed,passed:true,
  limits:["Native Canvas is not browser, mobile, gamepad or human gameplay validation.","No calibration to a film soundtrack; all three WAVs are original procedural textures.","Airborne boolean controls downwash; the simulation has no continuous altitude model."]};
writeFileSync(out+"weather-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,scenes:checks.length,rainAirbornePixelChannelsChangedBetweenViews:changed,files:["weather-runtime.png","weather-runtime-review.json"]}));
