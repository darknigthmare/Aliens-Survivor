// Native renderer proof of the two independently authored flanks and the ORI
// medical support. Fixture images do not constitute a browser playtest.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath,pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,loadImage}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url));
const {drawVehicle,makeVehicle,VEHICLE_TYPES,vehicleObliqueLayout,APC_VIEW_V156,CHEYENNE_VIEW_V155,CHEYENNE_LANDED_VIEW_V156,
  APC_WEST_VIEW_V157,CHEYENNE_WEST_VIEW_V157,CHEYENNE_LANDED_WEST_VIEW_V157}=await import(pathToFileURL(root+"prototype/world-vehicles.mjs"));
const {drawMedevac}=await import(pathToFileURL(root+"prototype/world-medevac-art.mjs"));
const {setContextProjection,groundScale}=await import(pathToFileURL(root+"prototype/mission-projection.mjs"));
const views={apcThreeQuarter:APC_VIEW_V156,dropshipThreeQuarter:CHEYENNE_VIEW_V155,dropshipLandedThreeQuarter:CHEYENNE_LANDED_VIEW_V156,
  apcThreeQuarterWest:APC_WEST_VIEW_V157,dropshipThreeQuarterWest:CHEYENNE_WEST_VIEW_V157,dropshipLandedThreeQuarterWest:CHEYENNE_LANDED_WEST_VIEW_V157};
const art={apc:await loadImage(root+"assets/vehicles/expedition/m577.png"),dropship:await loadImage(root+"assets/vehicles/expedition/ud4l.png")};
for(const [key,view] of Object.entries(views))art[key]=await loadImage(root+view.path);
const rows=[{kind:"apc",label:"APC M577",scale:58,key:"apcThreeQuarter"},
  {kind:"dropship",label:"Cheyenne posé",scale:22,key:"dropshipLandedThreeQuarter"},
  {kind:"dropship",label:"Cheyenne en vol",scale:22,key:"dropshipThreeQuarter",airborne:true}];
const board=createCanvas(1800,1900),ctx=board.getContext("2d");
ctx.fillStyle="#111c23";ctx.fillRect(0,0,board.width,board.height);ctx.fillStyle="#e0ede6";ctx.font="bold 26px sans-serif";
ctx.fillText("V157 · Flancs opposés et support médical",24,38);ctx.font="16px sans-serif";ctx.fillStyle="#aec4c1";
ctx.fillText("Vrais drawVehicle + drawMedevac · images est historiques / images ouest dédiées · aucun miroir ni retournement à 180°",24,67);
ctx.fillText("Repère médical ORI activé pour contrôler son ancrage. Rectangle ambre : enveloppe de gameplay ; croix rose : pivot.",24,91);
const reports=[];
for(const [row,spec] of rows.entries())for(const [column,heading] of [0,Math.PI].entries()){
  const left=column*900,top=100+row*600,k=VEHICLE_TYPES[spec.kind],light=column===1;
  ctx.save();ctx.beginPath();ctx.rect(left,top,900,600);ctx.clip();ctx.fillStyle=light?"#dcded9":"#17252e";ctx.fillRect(left,top,900,600);
  ctx.fillStyle=light?"#17252e":"#e0ede6";ctx.font="bold 22px sans-serif";
  ctx.fillText(spec.label+" · "+(column?"ouest V157":"est V155/V156"),left+24,top+36);
  ctx.font="16px sans-serif";ctx.fillText(`Pose statique en trois quarts · fenêtre ±7,5° · ${k.length} × ${k.width} m de gameplay`,left+24,top+65);
  const v=makeVehicle({kind:spec.kind,zone:"yard",x:0,y:0,heading});v.airborne=!!spec.airborne;
  const s={zone:"yard",seat:0,vehicles:[v],time:0,medevac:{carrier:spec.kind,elapsed:1.2},stretcher:{stability:50}};
  const saved=JSON.stringify(s),layout=vehicleObliqueLayout(v,art,"three-quarter"),expected=views[spec.key+(column?"West":"")];
  assert.equal(layout.view,expected);assert.ok(Math.abs(layout.angle)<1e-10);
  ctx.save();ctx.translate(left+450,top+340);ctx.scale(spec.scale,spec.scale*groundScale("three-quarter"));
  setContextProjection(ctx,"three-quarter");
  const span=k.length*.65;ctx.strokeStyle=light?"#697d8345":"#6b909a55";ctx.lineWidth=1/spec.scale;
  for(let n=-Math.ceil(span);n<=Math.ceil(span);n++){ctx.beginPath();ctx.moveTo(n,-k.width);ctx.lineTo(n,k.width);ctx.stroke();}
  for(let n=-Math.ceil(k.width);n<=Math.ceil(k.width);n++){ctx.beginPath();ctx.moveTo(-span,n);ctx.lineTo(span,n);ctx.stroke();}
  ctx.save();ctx.rotate(heading);ctx.strokeStyle="#d99526";ctx.lineWidth=2/spec.scale;ctx.setLineDash([.25,.17]);
  ctx.strokeRect(-k.length/2,-k.width/2,k.length,k.width);ctx.setLineDash([]);ctx.restore();
  drawVehicle(ctx,v,art);
  drawMedevac(ctx,s,{x:-50,y:-50,w:100,h:100,scale:spec.scale},true,art);
  ctx.restore();assert.equal(JSON.stringify(s),saved);
  ctx.strokeStyle="#d75e9d";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left+443,top+340);ctx.lineTo(left+457,top+340);ctx.moveTo(left+450,top+333);ctx.lineTo(left+450,top+347);ctx.stroke();
  ctx.fillStyle=light?"#17252e":"#e0ede6";ctx.font="15px sans-serif";
  ctx.fillText("Croix et jauge sur le repère du PNG utilisé · 50 % de stabilité · 40 % de transfert (fixture)",left+24,top+551);
  ctx.fillText("Position de soutien ORI ; dimensions et caméra du jeu non certifiées par ces rendus",left+24,top+577);
  ctx.restore();
  reports.push({kind:spec.kind,airborne:!!spec.airborne,heading,scale:spec.scale,selectedId:layout.view.id,
    envelope:[k.length,k.width],imageDimensions:[layout.image.naturalWidth,layout.image.naturalHeight],
    width:layout.width,height:layout.height,angle:layout.angle,anchor:layout.view.anchor,
    medicalRoofNormalized:layout.view.medicalRoof,medicalRoofLocal:layout.medicalRoof,stateUnchanged:true});
}
const sha=bytes=>createHash("sha256").update(bytes).digest("hex"),out=root+"docs/art/v157";mkdirSync(out,{recursive:true});
writeFileSync(out+"/vehicle-directions-runtime.png",board.toBuffer("image/png"));
writeFileSync(out+"/vehicle-directions-runtime.json",JSON.stringify({version:157,backend:"@napi-rs/canvas native renderer; not browser",
  modules:{"prototype/world-vehicles.mjs":sha(readFileSync(root+"prototype/world-vehicles.mjs")),
    "prototype/world-medevac-art.mjs":sha(readFileSync(root+"prototype/world-medevac-art.mjs"))},
  assets:Object.fromEntries(Object.values(views).map(view=>[view.path,sha(readFileSync(root+view.path))])),reports,
  limitations:["Static poses, not eight-direction coverage or landing-gear animation.","The older east flight and landing images differ in framing; this pass preserves them.",
    "West flight/landing images share close framing and ground pivot but are not pixel-identical.","The procedural medical case and its roof attachment are original gameplay support, not an Aliens film prop.",
    "This directly exercises the shipped renderers at enlargement; it does not measure browser/mobile performance or certify 1:1 art."]},null,2)+"\n");
process.stdout.write(JSON.stringify({scenes:reports.length,selectedIds:reports.map(r=>r.selectedId),output:"docs/art/v157/vehicle-directions-runtime.png"})+"\n");
