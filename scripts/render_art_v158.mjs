// Native Canvas evidence of current defaults and explicitly inspected history.
// Every runtime fixture is save-valid; this is not a browser or human playtest.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";

const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),pending=[],origins=new WeakMap();
globalThis.Image=class extends NativeImage{
  addEventListener(type,listener){if(type==="load")(this.loadListeners??=[]).push(listener);}
  get src(){return this.requestedSource;}
  set src(value){
    this.requestedSource=String(value);const previousError=this.onerror;
    pending.push(new Promise((resolve,reject)=>{
      this.onload=()=>{this.decode().then(()=>{for(const listener of this.loadListeners??[])listener();resolve();},reject).catch(reject);};
      this.onerror=error=>{previousError?.(error);reject(error);};
    }));
    super.src=value instanceof URL?fileURLToPath(value):value;
  }
};
globalThis.DOMMatrix=DOMMatrix;
globalThis.OffscreenCanvas=class{constructor(w,h){
  const canvas=createCanvas(w,h),ctx=canvas.getContext("2d"),draw=ctx.drawImage;
  ctx.drawImage=function(...args){origins.set(canvas,origins.get(args[0])??args[0]);return draw.apply(this,args);};
  return canvas;
}};
globalThis.document={hidden:false,hasFocus:()=>true,createElement:type=>{
  if(type==="canvas")return createCanvas(1,1);throw Error("Unsupported element "+type);
}};
globalThis.localStorage={getItem:key=>key==="as-reduced-fx"?"1":key==="as-volume"?"0":null};
const mod=name=>import(pathToFileURL(root+"prototype/"+name));
const {INDIVIDUAL_SPRITES}=await mod("individual-sprite-registry-current.mjs");
const {individualSpriteForView,individualSpriteGeometry,loadIndividualSprite,individualSpriteReady,drawIndividualResource,drawIndividualWeapon}=await mod("individual-sprites-v145.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {drawMarine,loadMarineSprites}=await mod("marine.mjs");
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {create,addEnemy,clearLine,step}=await mod("core.mjs");
const {serializeRun,restoreRun}=await mod("save.mjs");
const {groundScale,setContextProjection}=await mod("mission-projection.mjs");
const sha=value=>createHash("sha256").update(value).digest("hex");
const manifest=JSON.parse(readFileSync(root+"data/individual-sprites-v158.json","utf8"));
const aurigaId="fr_f97_auriga_soldier__three_quarter_east";
const hasAuriga=manifest.entries.some(e=>e.id===aurigaId),weaponId="weapon_auriga_pistol";
const subjects=[
  {id:"annalee_call",hero:true,label:"Call jouable · pistolet du Betty conservé",note:"Kit réel Auriga, largeur 13 et offset [6,5]. Le corps actif garde son nouveau cadrage ; les mains restent une pose statique.",views:[
    {entry:"annalee_call",projection:"topdown",mode:"history",label:"DESSUS V145 · INSPECTION HISTORIQUE",caption:"Fichier conservé · corps ancien + même pistolet"},
    {entry:"annalee_call__topdown_v158",projection:"topdown",mode:"runtime",label:"DESSUS V158 · DÉFAUT ACTIF",caption:"Vrais drawMarine + drawIndividualWeapon"},
    {entry:"annalee_call__topdown_v158",projection:"topdown",mode:"pending",label:"CORPS V158 EN ATTENTE · SECOURS",caption:"Ancien PNG prêt, nouveau non prêt · aucun corps absent"}
  ]},
  {id:"fr_call_copy",label:"Copie de Call · rôle hostile ORI inchangé",note:"Le nouvel ennemi dorsal réemploie exactement le PNG de l’héroïne. Son rayon et son identité de simulation ne changent pas.",views:[
    {entry:"fr_call_copy",projection:"topdown",mode:"history",label:"DESSUS V145 · INSPECTION HISTORIQUE",caption:"Ancien costume toujours consultable explicitement"},
    {entry:"fr_call_copy__topdown_v158",projection:"topdown",mode:"runtime",label:"DESSUS V158 · DÉFAUT ACTIF",caption:"Même nouveau PNG que Call · facteur adapté au rayon"},
    {entry:"fr_call_copy__three_quarter_east",projection:"three-quarter",mode:"runtime",label:"TROIS QUARTS EST · V157 CONSERVÉ",caption:"Costume de comparaison · pose statique sans miroir"}
  ]},
  {id:"fr_wy_recovery_tech",label:"Technicien caméra · Alien³ / simulation ORI",note:"Cadrage après 16 ticks réels, rWindup=15 : pas de projectile ni de télégraphie de tir. La caméra fait partie du PNG.",views:[
    {entry:"fr_wy_recovery_tech",projection:"topdown",mode:"history",label:"DESSUS V145 · INSPECTION HISTORIQUE",caption:"Ancien vêtement conservé · historique non approuvé"},
    {entry:"fr_wy_recovery_tech__topdown_v158",projection:"topdown",mode:"runtime",label:"DESSUS V158 · DÉFAUT ACTIF",caption:"Vrai drawFranchiseEnemy · aucun équipement ajouté"},
    {entry:"fr_wy_recovery_tech__three_quarter_east",projection:"three-quarter",mode:"runtime",label:"TROIS QUARTS EST · V157 CONSERVÉ",caption:"Vêtement et accessoires comparables, vues distinctes"}
  ]}
];
if(hasAuriga)subjects.push({id:"fr_f97_auriga_soldier",label:"Soldat Auriga · Alien Resurrection / simulation",note:"Le dorsal historique reste le défaut de dessus. La nouvelle vue oblique est dédiée au flanc est, sans miroir à l’ouest.",views:[
  {entry:"fr_f97_auriga_soldier",projection:"topdown",mode:"runtime",label:"DESSUS HISTORIQUE · DÉFAUT CONSERVÉ",caption:"V145 toujours actif dans la vue dorsale"},
  {entry:aurigaId,projection:"three-quarter",mode:"runtime",label:"TROIS QUARTS EST · V158 ACTIF",caption:"Nouvelle vue réellement sélectionnée"},
  {entry:aurigaId,projection:"three-quarter",mode:"west",heading:Math.PI,label:"TROIS QUARTS OUEST · SECOURS",caption:"Silhouette tactique existante · zéro PNG retourné"}
]});

const resources=new Map(),sourceChecks=[],marineSprites=loadMarineSprites();
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
for(const id of new Set([...subjects.flatMap(s=>s.views.map(v=>v.entry)),weaponId]))resources.set(id,loadIndividualSprite(id));
await decoded();
for(const resource of resources.values()){
  const {entry,image}=resource;assert.ok(individualSpriteReady(resource),entry.id);
  const sourceSha256=sha(readFileSync(entry.src)),expected=manifest.entries.find(e=>e.id===entry.id);
  if(expected){assert.equal(fileURLToPath(entry.src),root+expected.path);assert.equal(sourceSha256,expected.sha256);}
  sourceChecks.push({id:entry.id,path:entry.path,sha256:sourceSha256,dimensions:[image.naturalWidth,image.naturalHeight],
    fromV158:!!expected,reuseOf:entry.reuseOf??null,supersedesView:entry.supersedesView??null,anchor:entry.anchor,drawWidth:entry.drawWidth??null,widthFactor:entry.widthFactor??null,mirrorSafe:entry.mirrorSafe??null});
}

// Reserve the complete canvas at a shared zoom and pivot, including the actual
// 56-unit fallback layers. Transparent margins are kept; the source PNGs are not cropped.
const zoom=6,padding=48;let above=28,below=28,side=28;
for(const subject of subjects)for(const view of subject.views){
  const resource=resources.get(view.entry),entry=resource.entry;
  const g=individualSpriteGeometry(entry,resource.image,subject.hero?{width:entry.drawWidth??56}:{radius:ROSTER_BY_ID[subject.id].r,heading:0});
  above=Math.max(above,-g.top);below=Math.max(below,g.top+g.height);side=Math.max(side,-g.left,g.left+g.width);
}
const W=Math.max(620,Math.ceil(side*zoom*2+padding*2)),H=Math.ceil((above+below)*zoom+padding*2);
const anchor={x:W/2,y:padding+above*zoom},columnStride=W+20,rowHeader=102,rowStride=rowHeader+H+42,boardHeader=122;
const board=createCanvas(columnStride*3,boardHeader+rowStride*subjects.length+60),g=board.getContext("2d");
g.fillStyle="#101a1d";g.fillRect(0,0,board.width,board.height);g.fillStyle="#dfebdf";g.font="bold 26px sans-serif";
g.fillText("V158 · Costumes dorsaux et sélection réelle",24,36);
g.font="15px sans-serif";g.fillStyle="#a9bfb7";
g.fillText("Zoom ×6 commun · nouveaux défauts via les renderers livrés · anciennes images uniquement dans les panneaux d’inspection",24,64);
g.fillText("Fixtures sauvegardables · preuve Canvas natif, pas une partie navigateur. Images non retouchées ; fidélité 1:1 et prises d’arme non certifiées.",24,88);
g.fillText("Vert : collision au sol. Jaune : pivot du jeu. La pose en attente conserve le secours historique complet et le même pistolet.",24,110);
const checks=[];

function fixture(subject,view){
  if(subject.hero){
    const s=create(158,weaponId,"mission_survival_f97",subject.id);s.viewProjection=view.projection;
    return {s,e:s.p};
  }
  const heading=view.heading??0,s=create(158,"weapon_m41a","mission_salvage");s.viewProjection=view.projection;s.nextSpawn=1e9;s.p.reload=1e9;
  const e=addEnemy(s,subject.id,s.p.x-Math.cos(heading)*120,s.p.y);
  assert.ok(e&&clearLine(s.grid,e,s.p),"the staged actor has a valid target and unobstructed line");
  if(subject.id==="fr_wy_recovery_tech"){
    for(let i=0;i<16;i++)step(s,{x:0,y:0});
    assert.equal(e.rWindup,15);assert.equal(s.enemyShots.length,0);assert.equal(s.effects.length,0);
  }
  return {s,e};
}
function ground(ctx,projection){
  ctx.save();ctx.translate(anchor.x,anchor.y);ctx.scale(zoom,zoom*groundScale(projection));
  ctx.strokeStyle="#30494c";ctx.lineWidth=.6/zoom;
  for(let n=-120;n<=120;n+=10){ctx.beginPath();ctx.moveTo(-120,n);ctx.lineTo(120,n);ctx.moveTo(n,-120);ctx.lineTo(n,120);ctx.stroke();}
  ctx.strokeStyle="#637b72";ctx.lineWidth=1/zoom;ctx.beginPath();ctx.moveTo(-120,0);ctx.lineTo(120,0);ctx.stroke();ctx.restore();
}
function trace(ctx,paint){
  const draw=ctx.drawImage,scale=ctx.scale,dash=ctx.setLineDash,rotate=ctx.rotate;
  const draws=[],scales=[],dashes=[],rotations=[];
  ctx.drawImage=function(...args){
    const source=origins.get(args[0])??args[0],m=this.getTransform();
    assert.equal(args.length,5,"the character uses the complete PNG canvas");
    const [x,y,w,h]=args.slice(-4),points=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([u,v])=>({x:m.a*u+m.c*v+m.e,y:m.b*u+m.d*v+m.f}));
    draws.push({sourcePath:fileURLToPath(source.src).replace(root,""),sourceSha256:sha(readFileSync(new URL(source.src))),rasterCache:source!==args[0],
      destination:[x,y,w,h],matrix:{a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f},determinant:m.a*m.d-m.b*m.c,
      bounds:{left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))}});
    return draw.apply(this,args);
  };
  ctx.scale=function(x,y){scales.push([x,y]);return scale.call(this,x,y);};
  ctx.setLineDash=function(values){dashes.push([...values]);return dash.call(this,values);};
  ctx.rotate=function(angle){rotations.push(angle);return rotate.call(this,angle);};
  let result;try{result=paint();}finally{ctx.drawImage=draw;ctx.scale=scale;ctx.setLineDash=dash;ctx.rotate=rotate;}
  return {result,draws,scales,dashes,rotations};
}

for(const [row,subject]of subjects.entries()){
  const y=boardHeader+row*rowStride;
  g.fillStyle="#e0ecdf";g.font="bold 20px sans-serif";g.fillText(subject.label,24,y+24);
  g.fillStyle="#a5bdb3";g.font="14px sans-serif";g.fillText(subject.note,24,y+48);
  for(const [column,view]of subject.views.entries()){
    const {projection,mode}=view,x=column*columnStride+10,resource=resources.get(view.entry),entry=resource.entry,{s,e}=fixture(subject,view);
    const before=serializeRun(s),restored=restoreRun(before);assert.ok(restored);assert.equal(serializeRun(restored),before);
    if(mode!=="history")assert.equal(individualSpriteForView(subject.id,projection)?.id,entry.id);
    else assert.notEqual(individualSpriteForView(subject.id,projection)?.id,entry.id,"the historical comparator is no longer the default");
    const layer=createCanvas(W,H),ctx=layer.getContext("2d");ctx.fillStyle="#19292c";ctx.fillRect(0,0,W,H);ground(ctx,projection);
    ctx.save();ctx.translate(anchor.x,anchor.y);ctx.scale(zoom,zoom*groundScale(projection));ctx.translate(-e.x,-e.y);setContextProjection(ctx,projection);
    const decodedImage=resource.image;
    if(mode==="pending"){
      assert.ok(individualSpriteReady(resources.get("annalee_call")),"the obsolete body is already decoded in this loading fixture");
      resource.image=new NativeImage();assert.equal(individualSpriteReady(resource),false);
    }
    let proof;
    try{
      proof=trace(ctx,()=>{
        if(mode==="history"){
          assert.ok(drawIndividualResource(ctx,resource,{x:e.x,y:e.y,heading:0,...(subject.hero?{width:entry.drawWidth??56}:{radius:e.r})}));
          if(subject.hero)assert.ok(drawIndividualWeapon(ctx,s));
          return true;
        }
        if(subject.hero){drawMarine(ctx,s,marineSprites);assert.ok(drawIndividualWeapon(ctx,s));return true;}
        return drawFranchiseEnemy(ctx,e,s.p,s.tick);
      });
    }finally{resource.image=decodedImage;}
    assert.equal(proof.result,true);assert.equal(serializeRun(s),before,"drawing must not mutate a save or RNG");
    assert.ok(proof.scales.every(([sx,sy])=>sx>0&&sy>0),"no horizontal or vertical image mirroring");
    if(mode==="west"){
      assert.equal(entry.mirrorSafe,false);assert.ok(entry.directionCoverage.includes("east_authored"));
      assert.equal(proof.draws.length,0,"west falls back without drawing the east or dorsal PNG");
      assert.ok(proof.rotations.some(a=>Math.abs(a-Math.PI)<1e-8),"the tactical shape faces west");
    }else if(mode==="pending"){
      assert.equal(proof.draws.length,3,"the fallback contains legs, an unarmed torso and the same Auriga pistol");
      const paths=proof.draws.map(d=>d.sourcePath);
      assert.ok(paths.some(p=>p.endsWith("/legs/idle.png"))&&paths.some(p=>p.endsWith("/torso/unarmed.png")));
      assert.ok(paths.includes(INDIVIDUAL_SPRITES[weaponId].path));
      assert.equal(paths.includes(entry.path),false);assert.equal(paths.includes(INDIVIDUAL_SPRITES.annalee_call.path),false);
    }else{
      assert.equal(proof.draws.length,subject.hero?2:1,entry.id+" must be the selected body texture");
      const draw=proof.draws[0];assert.equal(draw.sourcePath,entry.path);
      const [dx,dy,dw,dh]=draw.destination,m=draw.matrix;
      assert.ok(Math.abs(dw-(subject.hero?entry.drawWidth:e.r*entry.widthFactor))<1e-8);
      const px=dx+dw*entry.anchor[0],py=dy+dh*entry.anchor[1];
      const projected={x:m.a*px+m.c*py+m.e,y:m.b*px+m.d*py+m.f};
      proof.pivotErrorPixels=Math.hypot(projected.x-anchor.x,projected.y-anchor.y);
      assert.ok(proof.pivotErrorPixels<.001,"image pivot coincides with the game contact within native float precision");
      proof.projectedPivot=projected;
    }
    for(const draw of proof.draws){
      const b=draw.bounds;assert.ok(draw.determinant>0);
      assert.ok(b.left>=padding-1&&b.top>=padding-1&&b.right<=W-padding+1&&b.bottom<=H-padding+1,"entire PNG stays inside the panel");
    }
    if(subject.id==="fr_wy_recovery_tech")assert.equal(proof.dashes.length,0,"framing cannot announce a weapon shot");
    ctx.strokeStyle="#8ce9ad";ctx.lineWidth=1.2/zoom;ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle="#ffd18e";ctx.lineWidth=1.5/zoom;ctx.beginPath();ctx.moveTo(e.x-1,e.y);ctx.lineTo(e.x+1,e.y);ctx.moveTo(e.x,e.y-1);ctx.lineTo(e.x,e.y+1);ctx.stroke();ctx.restore();
    g.fillStyle="#dcebdc";g.font="bold 15px sans-serif";g.fillText(view.label,x+10,y+75);
    g.fillStyle="#93b5a8";g.font="13px sans-serif";g.fillText(view.caption,x+10,y+94);
    g.drawImage(layer,x,y+rowHeader);g.fillStyle="#b6cbbb";g.font="13px monospace";
    g.fillText(mode==="west"?"0 PNG · secours procédural · pas de miroir":mode==="pending"?"Secours réel : jambes + torse + même pistolet":subject.hero?"Largeur du corps "+entry.drawWidth.toFixed(3)+" · arme 13":"Facteur de largeur "+entry.widthFactor.toFixed(3)+" · rayon "+e.r,x+10,y+rowHeader+H+23);
    checks.push({subject:subject.id,projection,heading:view.heading??0,entry:entry.id,renderedEntry:["west","pending"].includes(mode)?null:entry.id,
      renderer:mode==="history"?"drawIndividualResource (explicit historical inspection)":subject.hero?"drawMarine + drawIndividualWeapon":"drawFranchiseEnemy",
      mode,fromV158:mode==="runtime"&&manifest.entries.some(e=>e.id===entry.id),historical:mode==="history",zoom,radius:e.r,groundPivot:anchor,
      state:{mission:s.missionId,crewId:s.crewId,weaponId:s.weaponId,tick:s.tick,rWindup:e.rWindup??null,rTicks:e.rTicks??null,rng:s.rng,enemyShots:s.enemyShots.length,effects:s.effects.length},
      saveHash:sha(before),saveValid:true,saveUnchanged:true,noMirror:true,fullPngCanvasInsideViewport:true,...proof});
  }
}
g.fillStyle="#9fb8ae";g.font="14px sans-serif";
g.fillText("Les trois anciens dorsaux restent consultables ; seuls leurs défauts de jeu sont remplacés. Aucune animation complète ni conformité 1:1 n’est revendiquée.",24,board.height-32);
const out=root+"docs/art/v158/";mkdirSync(out,{recursive:true});
writeFileSync(out+"character-runtime.png",board.toBuffer("image/png"));
const modules=["prototype/individual-sprites-v145.mjs","prototype/marine.mjs","prototype/franchise-art.mjs","prototype/individual-sprite-registry-current.mjs","prototype/individual-sprite-registry-v158.mjs","scripts/render_art_v158.mjs"];
const report={version:158,method:"Actual drawMarine/drawIndividualWeapon and drawFranchiseEnemy on @napi-rs/canvas with decoded source PNGs; historical comparison explicitly uses drawIndividualResource. Texture-cache origins and native transforms are traced at drawImage calls.",
  scope:"Three corrected dorsal defaults, preserved three-quarter counterparts, a real pending-body fallback for Call, and the Auriga soldier when present in the assembled manifest.",
  dimensions:[board.width,board.height],panelDimensions:[W,H],commonZoom:zoom,commonGroundPivot:anchor,
  sources:sourceChecks,modules:modules.map(path=>({path,sha256:sha(readFileSync(root+path))})),checks,panels:checks.length,passed:true,
  limits:[
    "Native staged renderer evidence; not browser, mobile, gamepad, full scene collision or human gameplay validation.",
    "Historical comparators are direct inspections of retained PNGs, not the current default selector. Current panels use the shipped runtime renderers.",
    "The pending-body panel substitutes an undecoded NativeImage on the active resource while the historical body remains decoded. The save and physical actor are unchanged.",
    "Call's actual Auriga kit retains its separate pistol. Unlike baked-weapon torso replacements, this pistol remains available over the unarmed fallback; no playable equipment rule is changed.",
    "Costumes, seams and proportions remain generated interpretations. Pistol grip, hands, soles, metric scale and requested camera angles are not certified.",
    "Dorsal views can rotate in the ground plane without a horizontal mirror. A static rotation is not an action cycle or complete oblique direction coverage.",
    "The technician framing fixture advances 16 actual core ticks with no projectile or weapon telegraph; broader V157 behaviour tests remain separate.",
    "Generated images remain review-pending. Native geometry and save checks do not substitute for artistic approval."
  ]};
writeFileSync(out+"character-runtime.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,panels:checks.length,newViews:checks.filter(c=>c.fromV158).length,pendingBodyFallbacks:checks.filter(c=>c.mode==="pending").length,westFallbacks:checks.filter(c=>c.mode==="west").length,dimensions:report.dimensions,files:["character-runtime.png","character-runtime.json"]}));
