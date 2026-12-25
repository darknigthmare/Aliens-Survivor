// Preuve native du drawScene connecté aux événements réels ; aucun playtest navigateur.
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
const {beginWorld,getZone,encodeWorld,boardOrLeave,flight,stepWorld,interact}=await mod("world-engine.mjs");
const {convoyAction}=await mod("world-convoy.mjs");
const {loadWorldArt,drawScene}=await mod("world-render.mjs");
const {refreshFieldSettings}=await mod("field-audio.mjs");
const {vehicleMix}=await mod("world-space-audio.mjs");
const {vehicleTransitionFrame}=await mod("world-vehicle-fx-v156.mjs");
const art=loadWorldArt(hadley);
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();
const width=900,height=520,panelW=920,row=458;
const board=createCanvas(panelW*2,110+row*4),g=board.getContext("2d");
g.fillStyle="#10191d";g.fillRect(0,0,board.width,board.height);g.fillStyle="#dcebdc";g.font="bold 26px sans-serif";
g.fillText("V156 · Moteur APC et transitions du Cheyenne",24,38);g.font="15px sans-serif";g.fillStyle="#a9bfb7";
g.fillText("Vrai drawScene · actions flight/convoi existantes · sons et VFX ORI · scènes natives de contrôle, pas un playtest",24,66);
g.fillText("À gauche : caméra du jeu. À droite : détail agrandi du même rendu. Les dimensions du prototype restent des adaptations.",24,89);
const specs=[];
for(const transition of ["jetLift","jetSettle"])for(const projection of ["topdown","three-quarter"])
  specs.push({transition,projection,seconds:transition==="jetLift"?.35:.3});
specs.push({transition:"jetSettle",projection:"three-quarter",seconds:.3,reduced:true});
specs.push({transition:"jetSettle",projection:"three-quarter",seconds:2});
specs.push({apc:true,projection:"topdown"},{apc:true,convoy:true,projection:"three-quarter"});
const checks=[];
for(const [i,spec] of specs.entries()){
  const s=beginWorld(hadley);s.viewProjection=spec.projection;
  reduced=!!spec.reduced;refreshFieldSettings(true);
  const canvas=createCanvas(width,height),ctx=canvas.getContext("2d");
  const render=()=>drawScene(ctx,width,height,hadley,s,art,null);
  render();await decoded();
  let action;
  if(spec.apc){
    interact(hadley,s);boardOrLeave(hadley,s);
    if(spec.convoy){
      convoyAction(hadley,s,"add",{zone:s.zone,x:1040,y:420});
      action=convoyAction(hadley,s,"start","marine");assert.equal(s.convoy.mode,"auto");
    }else action="Commande réelle forward=1 pendant 0,7 s";
    for(let n=0;n<(spec.convoy?240:42);n++)stepWorld(hadley,s,spec.convoy?{}:{forward:1},1/60);
  }else{
    const ship=s.vehicles.find(v=>v.kind==="dropship");
    Object.assign(s.player,{x:ship.x,y:ship.y});boardOrLeave(hadley,s);
    action=flight(hadley,s);assert.equal(action,"En vol.");render();
    if(spec.transition==="jetSettle"){
      for(let n=0;n<100;n++)stepWorld(hadley,s,{},1/60);
      action=flight(hadley,s);assert.equal(action,"Dropship posé.");render();
    }
    for(let n=0;n<Math.round(spec.seconds*60);n++)stepWorld(hadley,s,{},1/60);
  }
  await decoded();
  const before=encodeWorld(s);let rawStyle,stack=[],fxStrokes=0;const vehicleDraws=[];
  const tracer=new Proxy(ctx,{
    set(target,key,value){if(key==="strokeStyle")rawStyle=value;target[key]=value;return true;},
    get(target,key){
      if(key==="save")return()=>{stack.push(rawStyle);target.save();};
      if(key==="restore")return()=>{rawStyle=stack.pop();target.restore();};
      if(key==="stroke")return()=>{if(rawStyle==="#bdd3cf")fxStrokes++;target.stroke();};
      if(key==="drawImage")return(...args)=>{
        const [name]=Object.entries(art.vehicles).find(([,image])=>image===args[0])??[];
        if(name)vehicleDraws.push({name,fxStrokesAlreadyPainted:fxStrokes});
        return target.drawImage(...args);
      };
      const value=target[key];return typeof value==="function"?value.bind(target):value;
    }
  });
  const c=drawScene(tracer,width,height,hadley,s,art,null),frame=vehicleTransitionFrame(s);
  assert.equal(encodeWorld(s),before);assert.equal(stack.length,0);
  const effectExpected=!!spec.transition&&!spec.reduced&&spec.seconds<1;
  assert.equal(fxStrokes,effectExpected?6:0);
  if(effectExpected)assert.ok(vehicleDraws.filter(v=>v.name.startsWith("dropship")).every(v=>v.fxStrokesAlreadyPainted===6),
    "Le souffle transitoire est sous la coque, pas au-dessus du véhicule");
  const control=createCanvas(width,height),baseline=structuredClone(s);
  drawScene(control.getContext("2d"),width,height,hadley,baseline,art,null);
  const livePixels=ctx.getImageData(0,0,width,height).data,controlPixels=control.getContext("2d").getImageData(0,0,width,height).data;
  let changedPixels=0;const differences=[];
  for(let n=0;n<livePixels.length;n+=4)if(livePixels[n]!==controlPixels[n]||livePixels[n+1]!==controlPixels[n+1]||
    livePixels[n+2]!==controlPixels[n+2]||livePixels[n+3]!==controlPixels[n+3]){
      changedPixels++;
      if(differences.length<12)differences.push({x:n/4%width,y:Math.floor(n/4/width),a:[...livePixels.subarray(n,n+4)],b:[...controlPixels.subarray(n,n+4)]});
    }
  if(effectExpected)assert.ok(changedPixels>0);
  else if(spec.transition)assert.equal(changedPixels,0,JSON.stringify({spec,differences}));
  const v=s.vehicles[s.seat],mix=vehicleMix(s,getZone(hadley,s.zone));
  if(spec.apc)assert.ok(mix.level>0);else assert.equal(mix.level,0);
  const title=spec.apc?(spec.convoy?"APC · convoi réel":"APC · conduite manuelle"):
    (spec.transition==="jetLift"?"Cheyenne · décollage":"Cheyenne · pose")+(spec.reduced?" · effets réduits":spec.seconds>1?" · effet expiré":"");
  const x=i%2*panelW+15,y=110+Math.floor(i/2)*row;
  g.fillStyle="#dcebdc";g.font="bold 19px sans-serif";g.fillText(title,x+5,y+24);
  g.fillStyle="#a9bfb7";g.font="14px monospace";g.fillText(spec.projection==="topdown"?"Vue de dessus":"Vue trois quarts",x+5,y+47);
  g.drawImage(canvas,x,y+64,450,260);
  const sx=(v.x-c.x)*c.scale,sy=(v.y-c.y)*c.scale*c.verticalScale;
  const cropW=(spec.apc?22:42)*c.scale,cropH=(spec.apc?17:32)*c.scale;
  const crop={x:sx-cropW/2,y:sy-cropH/2,w:cropW,h:cropH};
  assert.ok(crop.x>=0&&crop.y>=0&&crop.x+crop.w<=width&&crop.y+crop.h<=height);
  const enlargement=420/cropW,cropHeight=cropH*enlargement;
  g.drawImage(canvas,crop.x,crop.y,crop.w,crop.h,x+475,y+64,420,cropHeight);
  g.fillStyle="#a9bfb7";g.font="13px monospace";
  g.fillText(`Zoom jeu ${c.scale.toFixed(2)} · détail ×${enlargement.toFixed(2)}`,x+5,y+350);
  g.fillText(spec.apc?`Vitesse ${v.speed.toFixed(2)} · gain ${mix.level.toFixed(3)} · hauteur ${mix.rate.toFixed(3)}`:
    `Souffle ${fxStrokes} tracés · différence réelle ${changedPixels} pixels`,x+5,y+373);
  g.fillText("Sauvegarde inchangée · dessin par les modules du jeu",x+5,y+396);
  checks.push({...spec,action,time:s.time,zone:s.zone,camera:c,frame,fxStrokes,vehicleDraws,
    changedPixelsAgainstSameStateWithoutTransient:changedPixels,
    controlDifferenceExamples:!effectExpected?differences:undefined,mix,crop,enlargement,saveUnchanged:true});
}
const out=root+"docs/art/v156/";mkdirSync(out,{recursive:true});
writeFileSync(out+"vehicle-effects-runtime.png",board.toBuffer("image/png"));
const report={version:156,method:"Actual drawScene on @napi-rs/canvas, flight() events consumed once through drawFieldFx, actual fixed-step movement and convoy commands.",
  fixtures:"beginWorld(hadley); player staged at the existing dropship to board it. Flight/landing are accepted by the real engine; no new physics. APC manual/convoi retain the player's seat.",
  dimensions:[board.width,board.height],checks,passed:true,
  limits:["Native staging is not browser/mobile or human gameplay validation.","The scene is rendered muted; no physical listening of the WAV files was performed.",
    "Audio remains original, not calibrated to the film soundtrack. Vehicle dimensions and effect anchors are existing gameplay adaptations.",
    "The existing flight state is binary; this effect adds neither altitude, animated landing gear nor collision changes.",
    "Ground/heading views without a dedicated loaded sprite retain the historical dorsal. The crop only enlarges actual rendered pixels."]};
writeFileSync(out+"vehicle-effects-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,scenes:checks.length,fxStrokes:checks.map(c=>c.fxStrokes),changedPixels:checks.map(c=>c.changedPixelsAgainstSameStateWithoutTransient)}));
