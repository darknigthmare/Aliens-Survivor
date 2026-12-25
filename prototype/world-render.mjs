import {lueurConsole} from "./anim-props-v171.mjs";
import {dessinerMeteo,meteoMonde} from "./meteo-v172.mjs";
import {imageLOD} from "./lod-v172.mjs";
import {dessinerEauZone,dessinerNappe,eauDeZone,eauOmbree,gerbe,sillage} from "./liquides-v173.mjs";
import {massif,matiere as matiereSol,mursHabilles,ombreContact,ombreMur,ombrePortee,projetteOmbre,reliefLampe,REPETITIONS_SOL,socle,solVarie,volumeMur} from "./relief-v174.mjs";
import {imagesMatiereZone,matiereMonde,propMonde,tuyaux} from "./monde-textures-v171.mjs";
import {creerStreamer} from "./streaming-v172.mjs";
import {placeLabel} from "./mission-frame.mjs";
import {loadHiveModules,drawHiveModule} from "./hive-modules.mjs";
import {andyStation,andyAtConsole,liftWait} from "./world-renaissance.mjs";
import {loadRainSprites,drawRainExplorer} from "./rain.mjs";
import {drawRomulusHugger,loadRomulusHuggers} from "./world-romulus-huggers.mjs";
import {drawSwimmer} from "./world-swimmer.mjs";
import {drawSurveyCrew,drawSurveyField} from "./world-prometheus.mjs";
import {refreshFieldSettings} from "./field-audio.mjs";
import {drawFieldFx,drawHadleyRain} from "./field-fx.mjs";
import {hadleyWeather,updateRadio} from "./world-atmosphere.mjs";
import {drawHadleyLight,drawMist,drawVentWarning,drawVentPin,ventPin} from "./world-atmosphere-art.mjs";
import {drawDefense,drawDefenseMap} from "./world-defense-art.mjs";
import {boardingFrame,drawBoarding} from "./world-boarding-art.mjs";
import {groundScale, setContextProjection, contextProjection, drawUpright, worldToScreen, depthSorted} from "./mission-projection.mjs";
import {drawFieldMarine} from "./world-crew-art.mjs";
import {drawCrowd} from "./world-crowd-art.mjs";
import {drawConvoy} from "./world-relief-art.mjs";
import {drawConvoyRoute,drawConvoyRouteMap} from "./world-convoy-art.mjs";
import {drawDriver} from "./world-driver-art.mjs";
import {drawGrid} from "./world-grid-art.mjs";
import {drawGenerator} from "./world-generator-art.mjs";
import {drawStretcher} from "./world-stretcher-art.mjs";
import {drawColony} from "./world-colony-art.mjs";
import {drawWorks,drawWorksFloor} from "./world-works-art.mjs";
import {worksLoad} from "./world-works.mjs";
import {drawMedevac} from "./world-medevac-art.mjs";
import {drawFrontier} from "./world-frontier-art.mjs";
import {crewShadow,drawRunningLights,drawVehicleGround,drawWetGround,shadowSource} from "./world-storm-art.mjs";
import {drawRecovery,drawRecoveryMap} from "./world-recovery.mjs";
import {drawIncident,drawIncidentMap} from "./world-incident-art.mjs";
import {updateSpatialAudio} from "./world-space-audio.mjs";
import {actor, activeVehicle, getZone, objectivePoint, WARRIOR_METRES_PER_PIXEL} from "./world-engine.mjs";
import {drawWarrior,loadWarriorSprites} from "./warrior.mjs";
import {drawHordeSignals,drawChestPin} from "./world-signals.mjs";
import {drawSquad,drawLeader,drawAssignments,expeditionPins,drawExpeditionPins} from "./world-team-art.mjs";
import {drawCivilians} from "./world-civilian-art.mjs";
import {drawFreight,drawHold} from "./world-freight-art.mjs";
import {heldCrate} from "./world-freight.mjs";
import {drawFilmCreature,filmCreatureForWorld} from "./film-creatures.mjs";
import {loadFilmCreature} from "./film-creature-loader.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {trackerScan} from "./world-tracker.mjs";
import {WEAPON_DEFS} from "./core.mjs";
import {drawVehicle,loadVehicleArt,VEHICLE_TYPES} from "./world-vehicles.mjs";
import {loadMarineSprites,drawMarine} from "./marine.mjs";
import {drawLoaderStrike} from "./world-loader-combat.mjs";
import {isHadleyUplink,uplinkVisible,uplinkReady,drawHadleyUplink} from "./world-uplink-v155.mjs";
import {drawVehicleTransitions} from "./world-vehicle-fx-v156.mjs";
import {isProcessorCooling,coolingTowerLayout,coolingTowerVisible,coolingTowerReady,drawProcessorCooling} from "./world-cooling-v156.mjs";

function image(url){const im=new Image();im.src=url;return im;}
export function loadWorldArt(firstWorld){
  const art={tiles:{},props:{},creatures:{},patterns:new Map()};
  if(firstWorld?.id==="renaissance") loadRenaissanceArt(art);
  else if(firstWorld?.id==="auriga") loadAurigaArt(art);
  else if(firstWorld?.survey)loadSurveyArt(art);
  else loadMarineWorldArt(art);
  return art;
}
function loadMarineWorldArt(art){
  const {tiles,props,creatures}=art;
  for(const name of ["deck_plate","deck_grate"])
    tiles[name]=image(new URL(`../assets/environment/colony_hangar/v122/${name}.png`,import.meta.url));
  for(const tile of ["basalt","fossil","meadow","slag"]) tiles[tile]=image(new URL(`../assets/worlds/expedition/terrain/${tile}.png`,import.meta.url));
  for(const prop of ["roof","processor","derelict","pilot","rib","tank","rock","ruin","furnace","bed","bunk","table","console","pod","generator","tree","wheat","statue"])
    props[prop]=image(new URL(`../assets/worlds/expedition/props/${prop}.png`,import.meta.url));
  for(const pose of ["deck_plate","deck_grate","archive_sealed","relay_online"])
    props[pose]=image(new URL(`../assets/environment/colony_hangar/v113/${pose}.png`,import.meta.url));
  props.egg=image(new URL("../assets/enemies/xeno_ovomorph/aliens_1986/closed/fixed_000.png",import.meta.url));
  for(const pose of ["prowl_a","prowl_b"]) creatures[pose]=image(new URL(`../assets/enemies/xeno_warrior/aliens_1986/${pose}/east_000.png`,import.meta.url));
  for(const pose of ["crawl_a","crawl_b"]) creatures[pose]=image(new URL(`../assets/enemies/xeno_facehugger/aliens_1986/${pose}/north_000.png`,import.meta.url));
  for(const pose of ["contact_a","contact_b"]) creatures[pose]=image(new URL(`../assets/enemies/xeno_spitter/fireteam_elite/${pose}/west_000.png`,import.meta.url));
  art.marine=loadMarineSprites();
  art.vehicles=loadVehicleArt();
}

function loadRenaissanceArt(art) {
  art.renaissance={};
  for (const room of ["cryo","passage","lift"])
    art.renaissance[room]=image(new URL(`../assets/worlds/renaissance/${room}.webp`,import.meta.url));
  for (const fixture of ["cryofuel","thermostat","callbox"])
    art.props[fixture]=image(new URL(`../assets/worlds/renaissance/${fixture}.png`,import.meta.url));
  art.romulusHuggers=loadRomulusHuggers();
  art.rain=loadRainSprites();
  art.andy={};
  for (const gesture of ["waiting","reach","press"])
    art.andy[gesture]=image(new URL(`../assets/characters/andy_renaissance/${gesture}.png`,import.meta.url));
}

function loadAurigaArt(art) {
  art.betty={};
  for(const room of ["cargo","cockpit"])
    art.betty[room]=image(new URL(`../assets/worlds/betty/${room}.webp`,import.meta.url));
  for (const tile of ["auriga_bronze","auriga_grate","auriga_flood","auriga_dock"])
    art.tiles[tile]=image(new URL(`../assets/worlds/auriga/${tile}.png`,import.meta.url));
  for (const prop of ["auriga_vat","auriga_gate","auriga_island","auriga_well","auriga_interlock","technician_idle","technician_step_a","technician_step_b","technician_swim_a","technician_swim_b","xeno_swim_a","xeno_swim_b","xeno_swim_coil","xeno_swim_rush","xeno_swim_turn"])
    art.props[prop]=image(new URL(`../assets/worlds/auriga/${prop}.png`,import.meta.url));
}

function drawTechnician(ctx,s,zone,art) {
  const p=s.player, swimming=!!zone.airWells;
  const side=p.stride<20?"a":"b";
  const pose=swimming?"technician_swim_"+side:p.moving?"technician_step_"+side:"technician_idle";
  const frame=art.props[pose];
  if(!ready(frame))return;
  ctx.save();
  if(swimming)ctx.rotate(p.travelHeading);
  else if(Math.cos(p.travelHeading)<0)ctx.scale(-1,1);
  const size=swimming?2.95:2.3;
  ctx.drawImage(frame,-size/2,-size/2,size,size);
  ctx.restore();
}

function loadSurveyArt(art) {
  for (const tile of ["lv223_scree","lv223_stone","lv223_chamber","lv223_deck"]) {
    art.tiles[tile] = image(new URL(`../assets/worlds/lv223/${tile}.png`, import.meta.url));
  }
  for (const prop of ["lv223_head","lv223_urn","lv223_door","lv223_tripod","lv223_pyramid","lv223_suit_idle","lv223_suit_step_a","lv223_suit_step_b","lv223_suit_north_idle","lv223_suit_north_step_a","lv223_suit_north_step_b","lv223_suit_south_idle","lv223_suit_south_step_a","lv223_suit_south_step_b"]) {
    art.props[prop] = image(new URL(`../assets/worlds/lv223/${prop}.png`, import.meta.url));
  }
}

function loadHadleyArt(art) {
  for (const name of ["wetScree","wetConcrete","colonyDeck","serviceGrating"]) {
    art.tiles[name]=image(new URL(`../assets/environment/hadley_operations/${name}.png`, import.meta.url));
  }
  for (const name of ["freightCase","operationsCRT","workLight","cableReel","breakerOff","breakerOn","ventClosed","ventOpen",
    "surgicalTable","surgicalMultilight","bishopConduit","portableTerminal"]) {
    art.props[name]=image(new URL(`../assets/environment/hadley_operations/${name}.png`, import.meta.url));
  }
}

const ready=im=>im?.complete && im.naturalWidth>0;
const visible=(x,y,w,h,c)=>x+w/2>=c.x && y+h/2>=c.y && x-w/2<=c.x+c.w && y-h/2<=c.y+c.h;
// Le plan de surface est immuable. Ne refaire le tri que lorsque la caméra
// sort de la réserve de 16 mètres. Conserver l’ordre du plan et les objets
// réels, puis appliquer le même test de précision à chaque image.
const neighborhoods=new WeakMap();
export function sceneryFor(zone,c){
  if(!zone.exterior||zone.props.length+zone.walls.length<100)return zone;
  const prev=neighborhoods.get(zone);
  if(prev&&prev.count===zone.props.length+zone.walls.length&&c.x>=prev.x&&c.y>=prev.y&&
    c.x+c.w<=prev.right&&c.y+c.h<=prev.bottom)return prev;
  // 32 m de portée des phares, même lors d’un changement de zoom.
  const region={x:c.x-52,y:c.y-52,w:c.w+104,h:c.h+104};
  const next={x:c.x-16,y:c.y-16,right:c.x+c.w+16,bottom:c.y+c.h+16,
    count:zone.props.length+zone.walls.length,
    props:zone.props.filter(p=>visible(p.x,p.y,p.w,p.h,region)||
      (isHadleyUplink(p)&&uplinkVisible(p,region,"three-quarter"))||
      (isProcessorCooling(p)&&coolingTowerVisible(p,region))),
    walls:zone.walls.filter(([x,y,w,h])=>visible(x+w/2,y+h/2,w,h,region))};
  neighborhoods.set(zone,next);
  return next;
}
const palette={tundra:"#465157",colony:"#4b5759",derelict:"#494842",hive:"#3a3531",prison:"#584939",industrial:"#44494b",medical:"#586767",ship:"#4b5455",planet:"#525941"};
const terrainByTheme={derelict:"fossil",hive:"fossil",planet:"meadow",prison:"slag"};
function pattern(ctx,art,im,metres,box){
  if(!ready(im))return;
  metres*=REPETITIONS_SOL(im); // v1.74 : la mégatuile couvre quatre répétitions
  const key=im.src+":"+metres;
  if(!art.patterns.has(key)){
    const pat=ctx.createPattern(im,"repeat");
    if(!pat)return;
    pat.setTransform(new DOMMatrix().scale(metres/im.width,metres/im.height));
    art.patterns.set(key,pat);
  }
  ctx.fillStyle=art.patterns.get(key);ctx.fillRect(...box);
}

export function cameraFor(zone,state,width,height){
  const v=activeVehicle(state),subject=actor(state),verticalScale=groundScale(state.viewProjection);
  // Fill the viewport with the illustrated room and follow the actor on its cropped axis.
  const scale=zone.backdrop ? Math.max(32,width/zone.w,height/(zone.h*verticalScale)) :
    v?.airborne?2.7:v?.kind==="loader"?Math.max(14,Math.min(22,width/16)):v?7:zone.exterior?14:25;
  const w=width/scale,h=height/(scale*verticalScale);
  function edge(position,range,full){return full<range?(full-range)/2:Math.max(0,Math.min(full-range,position-range/2));}
  return {x:edge(subject.x,w,zone.w),y:edge(subject.y,h,zone.h),w,h,scale,verticalScale};
}
const aliases={crate:"archive_sealed",beacon:"relay_online",building:"roof",medbay:"bed",cryopod:"pod",field:"wheat",grate:"deck_grate",vent:"deck_grate"};
const roadbed=new Set(["road","path","pad","landingPad","water","wheat","field"]);
function roadLayer(ctx,scenery,art,s,c){
  for(const p of scenery.props)if(roadbed.has(p.kind)&&visible(p.x,p.y,p.w,p.h,c))prop(ctx,p,art,s.operations);
}

// Seul le revêtement immuable de la surface extérieure est mis en cache. Sa
// résolution est celle du tampon réel, y compris au DPR 2 des écrans mobiles.
// Limiter à une surface par écran et éviter les allocations pendant un zoom.
const grounds=new WeakMap();
function cachedGround(ctx,art,s,zone){
  if(typeof OffscreenCanvas==="undefined"||!ready(art.tiles.wetScree)||
     !ready(art.tiles.colonyDeck)||!ready(art.tiles.wetConcrete))return false;
  const {a:scale,d:scaleY,e,f}=ctx.getTransform(),w=ctx.canvas.width,h=ctx.canvas.height;
  const x=-e,y=-f,pad=104;
  if((w+pad*2)*(h+pad*2)>2600000||!(scale>0)||!(scaleY>0))return false;
  let g=grounds.get(ctx);
  if(!g||g.scale!==scale||g.scaleY!==scaleY||g.w!==w||g.h!==h||g.art!==art||g.zone!==zone||g.ctx.isContextLost?.()){
    const tile=new OffscreenCanvas(w+pad*2,h+pad*2);
    const context=tile.getContext("2d",{alpha:false});
    if(!context)return false;
    g={ctx:context,tile,scale,scaleY,w,h,zone,art,x:Infinity,y:Infinity};
    grounds.set(ctx,g);
  }
  if(x<g.x+1||y<g.y+1||x+w>g.x+g.tile.width-1||y+h>g.y+g.tile.height-1){
    g.x=Math.floor(x)-pad;g.y=Math.floor(y)-pad;
    // Both axes belong to the projected ground. A square-pixel cache still
    // needs the camera's vertical scale for its world bounds and road paint.
    const rect={x:g.x/scale,y:g.y/scaleY,w:g.tile.width/scale,h:g.tile.height/scaleY};
    g.ctx.setTransform(scale,0,0,scaleY,-g.x,-g.y);
    g.ctx.fillStyle=palette[zone.theme];g.ctx.fillRect(rect.x,rect.y,rect.w,rect.h);
    pattern(g.ctx,art,solVarie(art.tiles.wetScree),17,[rect.x,rect.y,rect.w,rect.h]);
    roadLayer(g.ctx,zone,art,s,rect);
  }
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(g.tile,g.x-x,g.y-y);ctx.restore();
  return true;
}

function prop(ctx,p,art,operations){
  const {kind,x,y,w,h}=p, box=[x-w/2,y-h/2,w,h];
  if(kind==="road"||kind==="path"){
    ctx.fillStyle="#414748";ctx.fillRect(...box);
    if(p.material)pattern(ctx,art,art.tiles[p.material],6,box);
    else{const sol=matiereSol(art.monde?.id==="planet4"?"dalle":"bitume");if(sol){pattern(ctx,art,sol,9,box);return;}}
    ctx.strokeStyle="#98967471";ctx.lineWidth=.12;ctx.strokeRect(...box);return;
  }
  if(kind==="landingPad"||kind==="pad"){
    ctx.fillStyle="#424a49";ctx.fillRect(...box);pattern(ctx,art,art.tiles[p.material]||art.props.deck_plate,5,box);
    ctx.strokeStyle="#d0b980";ctx.lineWidth=.21;ctx.strokeRect(...box);ctx.beginPath();
    ctx.ellipse(x,y,Math.min(w,h)*.34,Math.min(w,h)*.34,0,0,2*Math.PI);ctx.stroke();
    const r=Math.min(w,h)*.15;ctx.beginPath();ctx.moveTo(x-r/2,y-r);ctx.lineTo(x-r/2,y+r);ctx.moveTo(x+r/2,y-r);ctx.lineTo(x+r/2,y+r);ctx.moveTo(x-r/2,y);ctx.lineTo(x+r/2,y);ctx.stroke();return;
  }
  if(kind==="water"){if(eauOmbree())return;ctx.fillStyle="#304c52";ctx.fillRect(...box);ctx.strokeStyle="#608087";ctx.lineWidth=.3;ctx.strokeRect(...box);return;}
  if((kind==="pipe"||kind==="rail")&&tuyaux()){
    // v1.71 : faisceau de tuyaux généré, répété le long du prop, image carrée à l'épaisseur du prop.
    const im=tuyaux(),long=Math.max(w,h),ep=Math.min(w,h);
    ctx.save();ctx.translate(x,y);if(h>w)ctx.rotate(Math.PI/2);
    ctx.beginPath();ctx.rect(-long/2,-ep/2,long,ep);ctx.clip();
    for(let u=-long/2;u<long/2;u+=ep)ctx.drawImage(im,u,-ep/2,ep,ep);
    ctx.restore();return;
  }
  if(kind==="pipe"||kind==="rail"){
    ctx.fillStyle="#515a59";ctx.fillRect(...box);ctx.lineWidth=Math.min(w,h)*.1;ctx.strokeStyle="#9eaaa5";ctx.strokeRect(...box);return;
  }
  const haut=Math.max(.12,Math.min(2.8,Math.min(w,h)*.24)),pose=projetteOmbre(kind); // v1.74 : hauteur apparente du modèle
  let sprite=aliases[kind]||kind;
  if(kind==="operationsBreaker")sprite=operations?.phase==="idle"?"breakerOff":"breakerOn";
  if(kind==="operationsVent")sprite=operations?.elapsed>=p.opensAt?"ventOpen":"ventClosed";
  const variante=propMonde(art.monde,sprite);
  if(variante){
    // v1.71 : variante du monde, proportions gardées, tournée d'un quart si l'image et la boîte se croisent.
    const quart=(w>h)!==(variante.naturalWidth>variante.naturalHeight),bw=quart?h:w,bh=quart?w:h;
    const k=Math.min(bw/variante.naturalWidth,bh/variante.naturalHeight)*1.08,iw=variante.naturalWidth*k,ih=variante.naturalHeight*k;
    if(pose)ombrePortee(ctx,variante,x,y,iw,ih,haut,.55,quart);
    ctx.save();ctx.translate(x,y);if(quart)ctx.rotate(Math.PI/2);ctx.drawImage(imageLOD(ctx,variante,iw),-iw/2,-ih/2,iw,ih);ctx.restore();
    if(pose)reliefLampe(ctx,variante,x,y,iw,ih,art.lampe,quart);
    if(kind==="console")lueurConsole(ctx,x,y,Math.min(w,h)*.3,(globalThis.performance?.now?.()??0)/1000,x*.37+y);
    return;
  }
  const src=art.props[sprite];
  if(!ready(src)){ctx.fillStyle="#76847a";ctx.fillRect(...box);return;}
  if (kind.startsWith("lv223_") || kind.startsWith("auriga_") || ["cryofuel","thermostat","callbox"].includes(kind)) {
    const scale = Math.min(w / src.naturalWidth, h / src.naturalHeight);
    const width = src.naturalWidth * scale, height = src.naturalHeight * scale;
    if (pose) ombrePortee(ctx, src, x, y, width, height, haut);
    ctx.drawImage(src, x - width / 2, y - height / 2, width, height);
    if (pose) reliefLampe(ctx, src, x, y, width, height, art.lampe);
    return;
  }
  if(pose)ombrePortee(ctx,src,x,y,w,h,haut);
  ctx.drawImage(src,...box);
  if(pose)reliefLampe(ctx,src,x,y,w,h,art.lampe);
  // v1.73 : métal en fusion dans le creuset de la fonderie (centre et rayon relevés sur l'image).
  if(kind==="furnace")dessinerNappe(ctx,"fonte",x-.005*w,y-.13*h,.145*w,refreshFieldSettings()?0:(globalThis.performance?.now?.()??0)/2500,x,.9);
  if(kind==="console")lueurConsole(ctx,x,y,Math.min(w,h)*.45,(globalThis.performance?.now?.()??0)/1000,x*.37+y); // v1.71 : écran qui scintille
  if(kind==="operationsCRT" && operations && operations.phase!=="idle"){
    const left=box[0]+w*.25,top=box[1]+h*.32;
    ctx.fillStyle="#b1e49b";ctx.fillRect(left,top,w*.25,h*.025);
    if(operations.phase==="transferring"){
      // The sweep stays inside the curved glass while the link is active.
      ctx.fillStyle="#73bd78";ctx.fillRect(left,top+h*.09,w*(.05+.27*(operations.elapsed%1)),h*.045);
    }
  }
}
function marker(ctx,x,y,color,scale,size=6){
  const d=size/scale;ctx.beginPath();ctx.moveTo(x,y-d);ctx.lineTo(x+d,y);ctx.lineTo(x,y+d);ctx.lineTo(x-d,y);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();ctx.lineWidth=1/scale;ctx.strokeStyle="#182321";ctx.stroke();
}
function enemy(ctx,e,state,art,i){
  const creatureId=filmCreatureForWorld(state.worldId,e.kind);
  if(creatureId) {
    const frames=loadFilmCreature(creatureId);
    if(drawUpright(ctx,e.x,e.y,()=>drawFilmCreature(ctx,e,state.tick,frames,creatureId,{reduced:refreshFieldSettings()})))return;
    // Missing/pending textures use the species' procedural prototype silhouette,
    // rather than relabelling the ribbed 1986 Warrior as another film's adult.
    const type={runner:"fr_runner",big_chap:"fr_big_chap",protomorph:"fr_protomorph",stompy:"fr_isolation_drone"}[creatureId];
    const a=e.heading??0,target={x:e.x+Math.cos(a),y:e.y+Math.sin(a)};
    drawFranchiseEnemy(ctx,{...e,type,r:.55},target,state.tick);
    return;
  }
  if(e.motion && !activeVehicle(state) && e.kind==="warrior"){
    art.warriors??=loadWarriorSprites(true);
    ctx.save();ctx.translate(e.x,e.y);ctx.scale(WARRIOR_METRES_PER_PIXEL,WARRIOR_METRES_PER_PIXEL);
    drawWarrior(ctx,{x:0,y:0,r:11,motion:e.motion},art.warriors);ctx.restore();
    return;
  }
  if(e.kind?.startsWith("fr_")){
    const a=e.heading??0;drawFranchiseEnemy(ctx,{...e,type:e.kind,r:e.r??.55},{x:e.x+Math.cos(a),y:e.y+Math.sin(a)},state.tick);return;
  }
  const phase=e.moving && (Math.floor(state.time*6+i)%2);
  if(e.kind==="romulus_hugger") {
    if (state.checked.includes(0)) drawRomulusHugger(ctx,e,state.time,art.romulusHuggers,refreshFieldSettings());
    return;
  }
  if(e.kind==="swimmer") {
    drawSwimmer(ctx,e,state.time,art.props,refreshFieldSettings());
    return;
  }
  const pose=e.kind==="hugger"?(phase?"crawl_b":"crawl_a"):e.kind==="spitter"?(phase?"contact_b":"contact_a"):(phase?"prowl_b":"prowl_a");
  const im=art.creatures[pose];
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.heading+(e.kind==="hugger"?Math.PI/2:e.kind==="spitter"?Math.PI:0));
  if(ready(im)){
    const size=e.kind==="hugger"?1.8:3.45;
    ctx.drawImage(im,-size/2,e.kind==="warrior"?-.78*size:-size/2,size,size);
  }else{ctx.fillStyle="#c06d55";ctx.fillRect(-.35,-.35,.7,.7);}
  ctx.restore();
}

const backdropOf=(art,zone)=>zone.backdrop&&(art.renaissance?.[zone.backdrop]||art.betty?.[zone.backdrop]);
const TEINTE_ROCHE={fury161:[92,88,92],planet4:[88,94,80],lv223:[122,119,114],defaut:[104,102,98]};
export function drawScene(ctx,width,height,world,s,art,destination){
  setContextProjection(ctx,s.viewProjection);
  if(world.id==="renaissance" && !art.renaissance) loadRenaissanceArt(art);
  if((world.site??world.id)==="hadley"&&!art.tiles.wetScree)loadHadleyArt(art);
  if(world.survey && !art.tiles.lv223_scree)loadSurveyArt(art);
  if(world.id==="auriga" && !art.tiles.auriga_bronze)loadAurigaArt(art);
  if(!world.unarmed && !world.survey && !art.marine)loadMarineWorldArt(art);
  const zone=getZone(world,s.zone),c=cameraFor(zone,s,width,height),v=activeVehicle(s);
  art.lampe=v||zone.backdrop?null:{x:s.player.x,y:s.player.y,cap:s.player.heading??0,t:s.tick,force:zone.exterior?.55:.8}; // v1.74 : la lampe du joueur accroche le relief
  art.monde=world;const matiere=matiereMonde(world,zone);
  (art.streamer??=creerStreamer({images:(z,w)=>[...imagesMatiereZone(w,z,k=>aliases[k]||k),
    z.backdrop&&(art.renaissance?.[z.backdrop]||art.betty?.[z.backdrop]),...(z.props??[]).map(p=>art.props[aliases[p.kind]||p.kind])].filter(Boolean)}))(world,s.zone); // v1.71 : sol, mur et props du monde
  const sky=(world.site??world.id)==="hadley"?hadleyWeather(s.time,refreshFieldSettings()):null;
  const transition=sky?boardingFrame(s,c,sky.reduced):null;
  const scenery=sky?sceneryFor(zone,c):zone;
  const radioSent=sky&&updateRadio(s);
  if(sky)updateSpatialAudio(s,zone,sky);
  if(zone.theme==="hive")art.hive??=loadHiveModules();
  ctx.fillStyle="#0c1416";ctx.fillRect(0,0,width,height);
  ctx.save();ctx.scale(c.scale,c.scale*c.verticalScale);ctx.translate(-c.x,-c.y);
  ctx.beginPath();ctx.rect(0,0,zone.w,zone.h);ctx.clip();
  const alien=zone.theme==="derelict"||zone.theme==="hive";
  if(!sky||zone.id!=="lv426"||transition||!cachedGround(ctx,art,s,zone)){
    ctx.fillStyle=palette[zone.theme]||"#484b45";ctx.fillRect(c.x,c.y,c.w,c.h);
    let mat=zone.theme==="hive"&&ready(art.hive?.resin_floor)?art.hive.resin_floor:zone.surface?art.tiles[zone.surface]:zone.exterior||alien?art.tiles[terrainByTheme[zone.theme]||"basalt"]:art.props.deck_plate;
    const colonyDeck=zone.surface==="colonyDeck" || (!zone.exterior && !alien && !zone.surface);
    const module=zone.surface==="serviceGrating"?art.tiles.deck_grate:colonyDeck?art.tiles.deck_plate:null;
    if(ready(module))mat=module;
    if(matiere?.sol)mat=matiere.sol;
    if(zone.exterior&&mat!==matiere?.sol)mat=solVarie(mat);
    pattern(ctx,art,mat,mat===matiere?.sol?4:mat===module?6:zone.exterior?17:alien?5:3,[c.x,c.y,c.w,c.h]);
    if(zone.theme==="hive" && ready(art.hive?.resin_floor)){
      ctx.fillStyle="#06111678";ctx.fillRect(c.x,c.y,c.w,c.h);
    }
    roadLayer(ctx,scenery,art,s,c);
  }
  if(sky&&zone.exterior)drawWetGround(ctx,scenery,c,sky);
  const meteo=zone.exterior?meteoMonde(world,s.time,sky,refreshFieldSettings()):null,eau=eauDeZone(world,zone);
  const uplink=scenery.props.find(isHadleyUplink);
  const illustratedUplink=uplink&&uplinkReady(uplink,contextProjection(ctx))?uplink:null;
  // v1.74 : murs en volume. Ombres d'abord, pour que les murs voisins recouvrent celles qui tombent sur eux.
  const habilles=eauOmbree()&&!sky?mursHabilles(zone):null,plein=!backdropOf(art,zone)&&zone.theme!=="hive"&&!zone.hullEdges&&eauOmbree();
  if(plein)for(const rect of scenery.walls){
    if(zone.scenicWalls?.has(rect)||eau?.murs.has(rect)||zone.exterior&&!sky||!visible(rect[0]+rect[2]/2,rect[1]+rect[3]/2,rect[2]+3,rect[3]+3,c))continue;
    ombreMur(ctx,rect,zone.exterior?1.6:1);
  }
  for(const rect of scenery.walls){
    if(zone.scenicWalls?.has(rect)||eau?.murs.has(rect))continue;
    const [x,y,w,h]=rect;
    // The dedicated transparent tower replaces only this wall's generic paint.
    // Keep the solid rectangle in the world for collisions and the chart.
    if(illustratedUplink&&x===illustratedUplink.x-illustratedUplink.w/2&&y===illustratedUplink.y-illustratedUplink.h/2&&
      w===illustratedUplink.w&&h===illustratedUplink.h)continue;
    if(!visible(x+w/2,y+h/2,w,h,c))continue;
    if(zone.exterior&&habilles&&(habilles.has(rect)?socle(ctx,rect):massif(ctx,rect,TEINTE_ROCHE[world.id]??TEINTE_ROCHE.defaut)))continue;
    ctx.fillStyle=zone.exterior?"#34403f":alien?"#151a18":"#1c2a2d";ctx.fillRect(x,y,w,h);
    if(matiere?.mur){
      pattern(ctx,art,matiere.mur,3,rect);ctx.fillStyle="#05080b40";ctx.fillRect(x,y,w,h);
      if(plein)volumeMur(ctx,zone,rect,1);
      else{ctx.strokeStyle="#00000099";ctx.lineWidth=.12;ctx.strokeRect(x,y,w,h);}
      continue;
    }
    if(zone.theme==="hive" && ready(art.hive?.resin_floor)){
      pattern(ctx,art,art.hive.resin_floor,5,rect);
      ctx.fillStyle="#0611168c";ctx.fillRect(...rect);continue;
    }
    if(zone.hullEdges) {
      ctx.save();ctx.globalAlpha=.14;pattern(ctx,art,art.tiles.auriga_dock,3,rect);ctx.restore();
      continue;
    }
    ctx.strokeStyle=zone.exterior?"#515b59":alien?"#726956":"#708381";ctx.lineWidth=zone.exterior?.22:.14;ctx.strokeRect(x,y,w,h);
    if(plein&&!zone.exterior)volumeMur(ctx,zone,rect,1);
  }
  // v1.73 : mer, lac ou pont inondé, ombrés par pixel, au-dessus du sol et sous les props.
  const temps=refreshFieldSettings()?0:s.time;
  if(eau&&dessinerEauZone(ctx,c,eau,{t:temps,cap:meteo?.cap??.4,vent:Math.min(1,(meteo?.vitesse??5)/12),couverture:meteo?.couverture??.2,pluie:meteo?.reduit?0:meteo?.pluie??0,eclair:meteo?.eclair??0})&&zone.airWells&&temps){
    sillage(ctx,s.player,s.player.x,s.player.y,temps,.5);
    for(const e of s.enemies)if(e.zone===zone.id&&e.hp>0)sillage(ctx,e,e.x,e.y,temps,.6);
  }
  if(zone.hullEdges) {
    ctx.beginPath();
    for(const [x1,y1,x2,y2] of zone.hullEdges){ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);}
    ctx.lineWidth=.26;ctx.strokeStyle="#555b53";ctx.stroke();ctx.lineWidth=.085;ctx.strokeStyle="#998d77";ctx.stroke();
  }
  const backdrop=backdropOf(art,zone);
  if(ready(backdrop)) {
    // The plate includes its own hull, furniture and light. Navigation, actors
    // and markers stay in world coordinates at every zoom.
    ctx.drawImage(backdrop,0,0,zone.w,zone.h);
  }
  if(zone.theme==="hive"){
    for(const piece of zone.hiveModules||[]){
      if(piece.kind!=="cocoon" && visible(piece.x,piece.y,piece.width,piece.width*1.5,c))
        drawHiveModule(ctx,art.hive,piece.kind,piece.x,piece.y,piece.width,piece.angle||0);
    }
  }
  const elevatedScenery=[];
  for(const p of scenery.props){
    if(isProcessorCooling(p)&&coolingTowerVisible(p,c,contextProjection(ctx))&&coolingTowerReady(p,contextProjection(ctx))){
      elevatedScenery.push({y:coolingTowerLayout(p,contextProjection(ctx)).depth,draw:()=>drawProcessorCooling(ctx,p)});
      // Retain the processor's existing roof, solid footprint and all entrances.
    }
    if(isHadleyUplink(p)){
      const projection=contextProjection(ctx);
      if(!uplinkVisible(p,c,projection))continue;
      if(projection==="three-quarter"&&uplinkReady(p,projection)){
        elevatedScenery.push({y:p.y+p.h/2,draw:()=>drawHadleyUplink(ctx,p)});
        continue;
      }
      if(drawHadleyUplink(ctx,p))continue;
      // The existing roof remains visible while the dedicated image loads.
    }
    if(zone.theme==="hive" && p.kind==="rib" && ready(art.hive?.resin_column)){
      if(!visible(p.x,p.y,p.w,p.h,c))continue;
      // Repeat full pieces inside the existing solid rectangle. Their artwork
      // cannot extend a collision obstacle across a previously clear passage.
      ctx.save();ctx.beginPath();ctx.rect(p.x-p.w/2,p.y-p.h/2,p.w,p.h);ctx.clip();
      const spacing=p.w*.85;
      // Resin-covered side faces make each solid footprint read as a continuous
      // obstacle while its underlay keeps the surrounding floor's exact phase.
      ctx.globalAlpha=.72;
      for(let y=p.y-p.h/2+spacing/2;y<p.y+p.h/2+spacing;y+=spacing){
        drawHiveModule(ctx,art.hive,"wall_straight",p.x-p.w/2,y,spacing*1.2,Math.PI/2);
        drawHiveModule(ctx,art.hive,"wall_straight",p.x+p.w/2,y,spacing*1.2,-Math.PI/2);
      }
      ctx.globalAlpha=1;
      for(let y=p.y-p.h/2+spacing;y<p.y+p.h/2+spacing;y+=spacing)
        drawHiveModule(ctx,art.hive,"resin_column",p.x,y,p.w*.92);
      ctx.restore();continue;
    }
    if(p.collectedAt!==undefined && s.checked.includes(p.collectedAt)) continue;
    if(!["road","path","pad","landingPad","wheat","field","water"].includes(p.kind)&&visible(p.x,p.y,p.w,p.h,c))prop(ctx,p,art,s.operations);
  }
  if(zone.theme==="hive")for(const piece of zone.hiveModules||[]){
    if(piece.kind==="cocoon" && visible(piece.x,piece.y,piece.width,piece.width*1.5,c))
      drawHiveModule(ctx,art.hive,piece.kind,piece.x,piece.y,piece.width);
  }
  const light=sky&&shadowSource(s,c,scenery);
  if(sky){
    drawHadleyLight(ctx,s,zone,c,sky,scenery);
    if(zone.exterior)drawVehicleTransitions(ctx,s,c,sky);
    if(zone.exterior)for(const vehicle of s.vehicles){
      if(vehicle.zone===s.zone&&visible(vehicle.x,vehicle.y,42,42,c))drawVehicleGround(ctx,vehicle,sky);
    }
  }
  for(const p of zone.portals)if(visible(p.x,p.y,2,2,c))marker(ctx,p.x,p.y,p.requires!==undefined && !s.checked.includes(p.requires)?"#ae8778":"#91e2d3",c.scale,5);
  for(let i=0;!world.horde && i<world.objectives.length;i++){
    const o=objectivePoint(world,s,i);if(o.zone===s.zone&&!s.checked.includes(i))marker(ctx,o.x,o.y,"#ffbc64",c.scale,8);
  }
  if(zone.id===andyStation.zone) {
    const {pose,angle}=andyAtConsole(s),frame=art.andy[pose];
    if(ready(frame)) {
      ctx.save();ctx.translate(andyStation.x,andyStation.y);ctx.rotate(angle);
      ctx.drawImage(frame,-1.26,-1.26,2.52,2.52);ctx.restore();
    }
  }
  const ops=world.operations;
  if (s.operations?.phase==="transferring" && world.objectives[ops.objective].zone===s.zone) {
    const terminal=world.objectives[ops.objective];
    ctx.lineWidth=1.3/c.scale;ctx.strokeStyle="#97d5bcaa";
    ctx.setLineDash([.45,.4]);ctx.beginPath();ctx.arc(terminal.x,terminal.y,ops.range,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    for (const vent of ops.vents) {
      const until=vent.at-s.operations.elapsed;
      if (until>0 && until<=2 && !(s.pack?.warning?.kind==="operations"&&s.pack.warning.x===vent.x)) {
        ctx.strokeStyle="#e9b56a";ctx.beginPath();ctx.arc(vent.x,vent.y,1.25,0,Math.PI*2);ctx.stroke();
      }
    }
  }
  const ex=world.extraction;
  if(world.horde) {
    drawHordeSignals(ctx,s,ex,c,refreshFieldSettings());
  } else if(ex.zone===s.zone) {
    const liftClosed=world.id==="renaissance" && (!s.checked.includes(2) || liftWait(s)>0);
    marker(ctx,ex.x,ex.y,liftClosed?"#b99167":"#a0e67e",c.scale,8);
  }
  if(s.campaign)drawHordeSignals(ctx,s,null,c,refreshFieldSettings()); // BL-LORE-18 : coffres d'élite de la campagne.
  if(s.works)drawWorksFloor(ctx,s,c,sky.reduced);
  if(s.freight)drawFreight(ctx,world,s,c,art.props.freightCase,refreshFieldSettings());
  if(s.defense)drawDefense(ctx,world,s,zone,c,refreshFieldSettings());
  if(s.incident)drawIncident(ctx,world,s,zone,c,refreshFieldSettings());
  if(s.colony)drawColony(ctx,world,s,zone,c,sky.reduced);
  if(s.grid)drawGrid(ctx,s,c,refreshFieldSettings());
  const generatorOverlays=[];
  if(s.career)drawGenerator(ctx,s,c,sky.reduced,
    (y,draw)=>elevatedScenery.push({y,draw}),draw=>generatorOverlays.push(draw));
  if(s.frontier)drawFrontier(ctx,s,c,refreshFieldSettings());
  if(sky&&s.pack?.warning?.zone===s.zone)drawVentWarning(ctx,s.pack.warning,c,sky);
  // The cutaway scenery is painted on its ground footprint. Bodies and vehicles
  // are sorted separately by support point, never by the end of a long tail.
  const actorPaints=[...elevatedScenery],oblique=contextProjection(ctx)==="three-quarter";
  const paintActor=(y,draw)=>oblique?actorPaints.push({y,draw}):draw();
  const drawContact=(e,i)=>{if(e.hp>0&&e.zone===s.zone&&e.hunt?.phase!=="attached"&&visible(e.x,e.y,12,12/c.verticalScale,c))paintActor(e.y,()=>{if(!zone.airWells)ombreContact(ctx,e.x,e.y,e.kind==="hugger"?.6:1.25,.6);enemy(ctx,e,s,art,i);});};
  s.enemies.forEach(drawContact);
  s.pack?.enemies.forEach(drawContact);
  // v1.24 Expédition de survie : contacts de la horde et traceurs du tir automatique.
  if (s.horde) {
    if(oblique)s.horde.enemies.forEach((e,i)=>{
      if(e.zone!==s.zone||!visible(e.x,e.y,12,12/c.verticalScale,c))return;
      paintActor(e.y,()=>{ctx.save();if(e.elite){
        ctx.strokeStyle="#ff8a5c";ctx.lineWidth=Math.max(.08,2/c.scale);ctx.beginPath();ctx.arc(e.x,e.y,1.3,0,Math.PI*2);ctx.stroke();
        ctx.translate(e.x,e.y);ctx.scale(1.7,1.7);ctx.translate(-e.x,-e.y);
      }enemy(ctx,e,s,art,i);ctx.restore();});
    });else drawCrowd(ctx,s,art,c,enemy);
    ctx.save();ctx.strokeStyle="rgba(255,214,120,.85)";ctx.lineWidth=Math.max(.05,1.2/c.scale);
    for(const t of s.tracers??[]){ctx.beginPath();ctx.moveTo(t.x1,t.y1);ctx.lineTo(t.x2,t.y2);ctx.stroke();}
    ctx.restore();
    drawLoaderStrike(ctx,s,refreshFieldSettings());
  }
  drawConvoy(ctx,s,c);
  if(s.driver)drawDriver(ctx,s,c);
  for(const vehicle of s.vehicles){
    const extent=vehicle.kind==="loader"?6:40;
    if(vehicle.zone!==s.zone||!visible(vehicle.x,vehicle.y,extent,extent,c))continue;
    paintActor(vehicle.y,()=>{
    drawVehicle(ctx,vehicle,art.vehicles,vehicle.kind==="loader"?{
      occupied:transition?.v===vehicle?(transition.enter?transition.t>.77:transition.t<.27):v===vehicle,
      held:heldCrate(s),clamp:!!worksLoad(s),pilot:art.marine.torso.unarmed,
      freightCase:art.props.freightCase,reduced:refreshFieldSettings()
    }:undefined);
    if(sky)drawRunningLights(ctx,vehicle,v===vehicle,sky);
    if(s.freight&&vehicle.kind!=="loader")drawHold(ctx,s,vehicle,c,refreshFieldSettings());
    // In the oblique view the hull is deferred into the depth-sorted queue.
    // Keep its medical roof attachment in the same layer, above this hull
    // and below later foreground actors. The dorsal order stays unchanged.
    if(oblique&&s.medevac&&vehicle===v)drawMedevac(ctx,s,c,sky.reduced,art.vehicles);
    });
  }
  if(s.works)drawWorks(ctx,s,c,sky.reduced);
  if(s.medevac&&!oblique)drawMedevac(ctx,s,c,sky.reduced);
  if(s.convoy)drawConvoyRoute(ctx,s,c);
  if(s.recovery)drawRecovery(ctx,world,s,zone,c,refreshFieldSettings());
  if(transition)paintActor(s.player.y,()=>drawBoarding(ctx,transition,art.marine));
  if(s.civilians)drawCivilians(ctx,world,s,zone,c,refreshFieldSettings(),transition,oblique?paintActor:undefined);
  if(s.stretcher)drawStretcher(ctx,s,c);
  if(s.squad)drawSquad(ctx,s,zone,c,art.marine,refreshFieldSettings(),transition,light,oblique?paintActor:undefined);
  if(!v&&!transition)paintActor(s.player.y,()=>{
    const p=s.player;
    if(sky)crewShadow(ctx,p,light);else if(!zone.airWells)ombreContact(ctx,p.x,p.y,.8,.65);
    ctx.save();ctx.translate(p.x,p.y);
    ctx.strokeStyle="rgba(203,243,173,.8)";ctx.lineWidth=1/c.scale;
    for(const start of [.12,Math.PI+.12]){
      ctx.beginPath();ctx.arc(0,0,.96,start,start+Math.PI*.78);ctx.stroke();
    }
    if (world.id==="renaissance") drawRainExplorer(ctx,art.rain,{
      heading:p.travelHeading,travelHeading:p.travelHeading,stride:Math.floor(p.stride/5),walking:p.moving,size:2.9
    });
    else if (world.id==="auriga") drawTechnician(ctx,s,zone,art);
    else if (world.survey) drawSurveyCrew(ctx,s,art);
    else {
      if(s.squad)drawLeader(ctx,p.heading,c.scale);
      const strike=trackerScan(s);
      const cooldown=s.trackerOn && strike && strike.elapsed<.25?WEAPON_DEFS.weapon_motion_tracker.interval:Number(s.cooldown>0);
      if(sky)drawFieldMarine(ctx,p,s,art.marine,s.trackerOn?"weapon_motion_tracker":"weapon_m41a",cooldown,sky.reduced);
      else{
        ctx.scale(.052,.052);
        drawMarine(ctx,{tick:s.tick,weaponId:s.trackerOn?"weapon_motion_tracker":"weapon_m41a",p:{x:0,y:0,r:8,marineHeading:p.heading,marineTravelHeading:p.travelHeading,
        marineStride:p.stride,marineLastStep:p.moving?s.tick:-1,marineLastShot:s.time-s.shotAt<.065?s.tick:-1,cooldown,
        invuln:s.hurt>.45}},art.marine);
      }
    }
    ctx.restore();
    if(world.id==="renaissance" && s.result==="lost"){
      const clasp=s.enemies.find(e=>e.zone===s.zone && e.hunt?.phase==="attached");
      if(clasp)drawRomulusHugger(ctx,clasp,s.time,art.romulusHuggers,refreshFieldSettings());
    }
  });
  for(const item of depthSorted(actorPaints))item.draw();
  for(const draw of generatorOverlays)draw();
  ctx.lineWidth=Math.max(.07,1.4/c.scale);ctx.strokeStyle="#ffcb72";
  for(const b of s.shots){ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*.018,b.y-b.vy*.018);ctx.stroke();}
  for(const hit of s.impacts){gerbe(ctx,hit.x,hit.y,1-hit.life/.24,hit.x*7+hit.y,1.9);ctx.strokeStyle="#c2db6d";ctx.beginPath();ctx.arc(hit.x,hit.y,.25+(.24-hit.life)*3,0,2*Math.PI);ctx.stroke();}
  if(zone.airWells) {
    ctx.fillStyle="rgba(24,106,111,.12)";ctx.fillRect(c.x,c.y,c.w,c.h);
    for(const well of zone.airWells) {
      ctx.strokeStyle="#b7dfcf";ctx.lineWidth=.07;
      const phase=refreshFieldSettings()?0:s.time%1;
      for(let i=0;i<3;i++){
        const t=(phase+i/3)%1;ctx.beginPath();ctx.arc(well.x+.38*Math.sin(i*3),well.y-1.2*t,.07+.12*t,0,Math.PI*2);ctx.stroke();
      }
    }
  }
  drawFieldFx(ctx,s,actor(s),.052,radioSent);
  if(world.survey) drawSurveyField(ctx,world,s,c,refreshFieldSettings());
  if(meteo)dessinerMeteo(ctx,c,meteo,!sky&&(ciel=>drawHadleyRain(ctx,c,s.time,ciel)));
  if(sky&&zone.exterior){
    drawMist(ctx,c,sky,true);
    drawHadleyRain(ctx,c,s.time,sky);
  }
  ctx.restore();
  if(destination){
    const {x:px,y:py}=worldToScreen(destination,c),{x:sx,y:sy}=worldToScreen(actor(s),c),dx=px-sx,dy=py-sy;
    if(px<18||py<18||px>width-18||py>height-18){
      const t=Math.min(dx>0?(width-18-sx)/dx:dx<0?(18-sx)/dx:Infinity,dy>0?(height-18-sy)/dy:dy<0?(18-sy)/dy:Infinity);
      ctx.save();ctx.translate(sx+dx*t,sy+dy*t);ctx.rotate(Math.atan2(dy,dx));ctx.fillStyle="#fac276";
      ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-6,-5);ctx.lineTo(-3,0);ctx.lineTo(-6,5);ctx.closePath();ctx.fill();ctx.restore();
    }
  }
  return c;
}

export function mapProjection(z,w,h,view){
  const pad=16,scale=Math.min((w-2*pad)/z.w,(h-2*pad)/z.h)*(view?.zoom||1);
  return {scale,ox:w/2-(view?.x??z.w/2)*scale,oy:h/2-(view?.y??z.h/2)*scale};
}
export function drawChart(ctx,w,h,world,s,z,goal,view,labels=false){
  const {scale,ox,oy}=mapProjection(z,w,h,view);
  ctx.fillStyle="#101d20";ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);
  ctx.fillStyle="#213439";ctx.fillRect(0,0,z.w,z.h);
  const unit=10**Math.floor(Math.log10(z.w/4));
  ctx.lineWidth=.6/scale;ctx.strokeStyle="#3a5052";ctx.beginPath();
  for(let i=0;i<=z.w;i+=unit){ctx.moveTo(i,0);ctx.lineTo(i,z.h);}
  for(let i=0;i<=z.h;i+=unit){ctx.moveTo(0,i);ctx.lineTo(z.w,i);}ctx.stroke();
  for(const p of z.props)if(["road","landingPad","pad","water","roof","derelict","processor","building"].includes(p.kind)){
    ctx.fillStyle=p.kind==="water"?"#43616c":"#51605c";ctx.fillRect(p.x-p.w/2,p.y-p.h/2,p.w,p.h);
  }
  ctx.fillStyle="#7c9290";for(const b of z.walls)ctx.fillRect(...b);
  for(const p of z.props)if(p.kind==="water"){ctx.fillStyle="#43616c";ctx.fillRect(p.x-p.w/2,p.y-p.h/2,p.w,p.h);}
  for(const p of z.portals)marker(ctx,p.x,p.y,"#80d8ce",scale,3.5);
  for(let i=0;!world.horde && i<world.objectives.length;i++){
    const o=objectivePoint(world,s,i);if(!s.checked.includes(i)&&o.zone===z.id)marker(ctx,o.x,o.y,"#f0b566",scale,4);
  }
  const teamPlan=s.squad||s.freight;
  if(!teamPlan)for(const v of s.vehicles)if(v.zone===z.id)marker(ctx,v.x,v.y,"#a4b9ee",scale,4);
  if(goal) {ctx.strokeStyle="#ffd086";ctx.lineWidth=1.4/scale;ctx.beginPath();ctx.arc(goal.x,goal.y,7/scale,0,2*Math.PI);ctx.stroke();}
  if(s.zone===z.id){const pos=actor(s);ctx.fillStyle="#d7ffae";ctx.beginPath();ctx.arc(pos.x,pos.y,4.5/scale,0,2*Math.PI);ctx.fill();}
  ctx.restore();
  ctx.font="11px monospace";ctx.fillStyle="#d0e2d8";
  const placed=[];
  if(s.convoy&&z.id==="lv426"){
    drawConvoyRouteMap(ctx,s,z,{scale,ox,oy});
    for(const point of s.convoy.points)placed.push({x:ox+point.x*scale-10,y:oy+point.y*scale+4,len:20});
  }
  if(s.recovery)drawRecoveryMap(ctx,world,s,z,{scale,ox,oy});
  if(s.incident)drawIncidentMap(ctx,world,s,z,{scale,ox,oy});
  if(s.defense)drawDefenseMap(ctx,world,s,z,{scale,ox,oy});
  if(s.squad)drawAssignments(ctx,s,z,{scale,ox,oy});
  if(teamPlan)drawExpeditionPins(ctx,expeditionPins(world,s,z,w,h,{scale,ox,oy}),placed);
  if(s.horde)for(const chest of s.horde.rewards.chests){
    if(chest.zone!==z.id)continue;
    const x=ox+chest.x*scale,y=oy+chest.y*scale;
    if(x<0||x>w||y<0||y>h)continue;
    drawChestPin(ctx,x,y);
    if(labels)placed.push({x:x-7,y:y-5,len:14});
  }
  const vent=ventPin(s,z,{ox,oy,scale});
  if(vent){
    drawVentPin(ctx,vent);placed.push({x:vent.x-13,y:vent.y+4,len:26});
  }
  if(labels){
    for(const lm of z.landmarks){
      // BL-LORE-02 : nom neutre des lieux en campagne (cadre « Avant le film »).
      const label=placeLabel(lm.label,!!s.career);
      const x=ox+lm.x*scale+5,y=oy+lm.y*scale-5,len=ctx.measureText(label).width;
      if(x<3||x+len>w-2||y<18||y>h-20||placed.some(p=>Math.abs(y-p.y)<14&&x<p.x+p.len&&p.x<x+len))continue;
      ctx.fillStyle="#142326dc";ctx.fillRect(x-2,y-10,len+4,13);ctx.fillStyle="#dfebde";ctx.fillText(label,x,y);placed.push({x,y,len});
    }
  }
  const magnitude=10**Math.floor(Math.log10(70/scale));
  const bar=[1,2,5].map(n=>n*magnitude).filter(n=>n*scale<92).pop()||magnitude;
  ctx.fillStyle="#112024e8";ctx.fillRect(4,h-21,Math.max(83,bar*scale+16),20);
  ctx.fillStyle="#c6d8ce";ctx.fillRect(9,h-6,bar*scale,1.5);ctx.fillText(bar+" m",9,h-9);
  if(labels){ctx.fillStyle="#d0e0cd";ctx.fillText("↑ N",w-32,15);}
}
