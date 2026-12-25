import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {loadIndividualSprite,individualSpriteReady,drawIndividualResource,individualViewCoverage,individualSpriteForView} from "./individual-sprites-v145.mjs";
import {bindSpriteMissionAccess} from "./individual-sprite-missions-v151.mjs";
import {loadProfile,PROFILE_KEY} from "./meta.mjs";

const $ = id => document.getElementById(id);
const select = $("sprite"), category = $("category"), batch = $("batch"), canvas = $("specimen"), sheet = $("contact-sheet");
const viewFilter=$("view-filter");
const missions=bindSpriteMissionAccess({select:$("mission-destination"),description:$("mission-presence"),status:$("mission-access-status"),missionLink:$("mission-launch"),worldLink:$("world-launch"),getProfile:()=>{
  try{return loadProfile(globalThis.localStorage).profile;}catch{return loadProfile(null).profile;}
}});
for(const id of Object.keys(INDIVIDUAL_SPRITE_BATCHES).sort((a,b)=>b-a))batch.add(new Option("V1."+id.slice(1),id));
const entries = Object.entries(INDIVIDUAL_SPRITES);
const name = (id,e) => e.label ?? e.name ?? id.replace(/^fr_|^pnj_|^weapon_/, "").replaceAll("_", " ");
let pending = 0;
const baseWidth = e => e.drawWidth ?? (e.category === "enemy" ? (e.widthFactor ?? 6) * 10 : e.category === "weapon" ? 32 : e.category === "prop" ? 100 : 56);

function prepare(surface) {
  const bounds = surface.getBoundingClientRect(), ratio = Math.min(2,window.devicePixelRatio || 1);
  surface.width = Math.round(bounds.width * ratio); surface.height = Math.round(bounds.height * ratio);
  const ctx = surface.getContext("2d"); ctx.scale(ratio,ratio);
  for (let y=0;y<bounds.height;y+=20) for (let x=0;x<bounds.width;x+=20) {
    ctx.fillStyle = ((x+y)/20)%2 ? "#172b27" : "#1c322d"; ctx.fillRect(x,y,20,20);
  }
  return {ctx,width:bounds.width,height:bounds.height};
}
function anchor(ctx,x,y) {
  ctx.strokeStyle="#ead2a2";ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.moveTo(x,y-7);ctx.lineTo(x,y+7);ctx.stroke();
}
function paint() {
  cancelAnimationFrame(pending); pending=0;
  const id=select.value, e=INDIVIDUAL_SPRITES[id], main=prepare(canvas), small=prepare(sheet);
  missions.show(e);
  if (!e) {
    $("specimen-name").textContent="Aucun sprite dans cette famille";$("inspection-status").textContent="Le catalogue ne contient pas encore d’export pour cette sélection.";
    for(const field of ["file-size","projection","runtime-use","source-work","pose-caption"])$(field).textContent="—";
    $("projection").dataset.projection="missing";$("view-coverage").textContent="Aucun fichier pour les filtres choisis. Le secours tactique reste utilisé en mission.";
    $("source-link").removeAttribute("href");$("heading").disabled=true;return;
  }
  const oblique=["three-quarter","high-oblique"].includes(e.projection),direction=$("heading");
  direction.disabled=oblique&&!e.mirrorSafe;direction.max=oblique?"180":"315";direction.step=oblique?"180":"45";
  if(oblique)direction.value=e.mirrorSafe&&Number(direction.value)>=180?"180":"0";
  const resource=loadIndividualSprite(id), ready=individualSpriteReady(resource), heading=Number(direction.value)*Math.PI/180;
  $("specimen-name").textContent=name(id,e); $("zoom-label").textContent="×"+$("zoom").value; $("heading-label").textContent=oblique?(Number(direction.value)===180?"Miroir horizontal autorisé":"Pose dessinée · "+({east:"est",south:"sud",west:"ouest",north:"nord"}[e.facing]??"fixe")):direction.value+"°";
  $("catalog-count").textContent=entries.length+" entrées · "+new Set(entries.map(([,e])=>String(e.src))).size+" fichiers · "+new Set(entries.map(([id,e])=>e.subjectId??id)).size+" sujets";
  $("projection").textContent=oblique?"Trois quarts · "+(Number.isFinite(e.cameraElevation)?"cible : "+e.cameraElevation+"° au-dessus du sol · angle non mesuré":"angle non mesuré"):e.projection==="topdown"?"Zénithale":e.projection??"à confirmer";
  const coverage=individualViewCoverage(e.subjectId??id);
  $("projection").dataset.projection=e.projection??"unknown";
  $("view-coverage").textContent="Zénithale : "+(coverage.topdown?"fichier disponible":"absente · secours tactique")+". Trois quarts : "+(coverage.threeQuarter?"fichier disponible":"absente · secours tactique")+". "+(oblique?"Une pose latérale dessinée, sans direction nord/sud ni marche complète.":"Les orientations affichées proviennent d’une seule image.");
  const vehicleDirection=e.facing==="west"?"Ouest":"Est",vehicleState=e.airborneOnly?"en vol":e.landedOnly&&e.subjectId==="vehicle_ud4l"?"au sol, train sorti":"au sol";
  if(e.runtimeUse==="authored_vehicle_renderer")$("view-coverage").textContent="Zénithale : rendu dorsal du véhicule disponible en mission. Trois quarts : pose "+vehicleDirection+" "+vehicleState+" (±7,5°). Les directions sans pose dédiée gardent le dorsal.";
  if(e.runtimeUse==="authored_environment_renderer")$("view-coverage").textContent="Trois quarts : structure fixe raccordée au processeur atmosphérique. Zénithale : décor dorsal existant, sans nouveau fichier dans ce lot.";
  const architectureFace=entries.some(([,candidate])=>(candidate.subjectId??candidate.id)===(e.subjectId??id)&&candidate.runtimeUse==="authored_architecture_face");
  if(architectureFace)$("view-coverage").textContent="Zénithale : fichier disponible. Trois quarts : parement sud disponible en coupe basse. Les autres faces et les coins conservent le décor de secours.";
  if(e.runtimeUse==="authored_architecture_face")$("projection").textContent="Trois quarts · parement sud en coupe basse";
  const propStateLabel=["prop_evolution_chest","prop_containment_vent"].includes(e.subjectId)?({closed:"fermé",open:"ouvert"})[e.propState]:({standby:"veille",online:"actif",sealed:"scellée",closed:"fermée",open:"ouverte",fixed:"fixe"})[e.propState];
  if(e.runtimeUse==="authored_interactive_prop_state"){
    const stateUse=e.subjectId==="prop_evolution_chest"?"Le coffre ouvert apparaît seulement pendant un choix de récompense en attente ; une récompense immédiate retire le coffre.":e.subjectId==="prop_field_case"?"La mallette posée s’ouvre après son déploiement tant qu’il reste des soins ; portée, elle n’est plus dessinée au sol.":"L’état change après interaction.";
    $("view-coverage").textContent="Trois quarts : état "+propStateLabel+" dessiné pour la scène fixe, sans miroir. Zénithale : les images "+(e.subjectId==="prop_field_case"?"V120":"V113")+" restent utilisées en mission ; elles ne sont pas ajoutées au catalogue individuel. "+stateUse;
    $("projection").textContent="Trois quarts · scène fixe face sud";
  }
  if(e.runtimeUse==="authored_floor_prop_state"){
    $("view-coverage").textContent="Trois quarts : clapet "+propStateLabel+" dessiné depuis le sud, affleurant au sol sous les acteurs, sans miroir. L’interaction de confinement choisit son état. Zénithale : les dessins V109 restent utilisés en mission, sans nouvel export dorsal.";
    $("projection").textContent="Trois quarts · clapet horizontal au sol";
  }
  if(e.runtimeUse==="authored_static_obstacle"){
    $("view-coverage").textContent="Trois quarts : pile fixe dessinée depuis le sud, sans miroir. La palette couvre son emprise existante de trois cases sur trois ; les acteurs passent devant ou derrière son volume. Zénithale : le dessin V114 reste utilisé en mission, sans nouvel export dorsal.";
    $("projection").textContent="Trois quarts · volume fixe face sud";
  }
  if(e.runtimeUse==="authored_hero_loadout"){
    const equipment=e.weaponPresentation==="baked_melee"?"Cette pose comprend l’aiguillon électrique du synthétique.":e.weaponPresentation==="baked"?"Cette pose comprend le M41A porté par l’opérateur.":"Le technicien garde les mains libres ; ses mines sont déployées au sol.";
    $("view-coverage").textContent="Trois quarts : flancs est et ouest dessinés, sans miroir. "+equipment+" Les autres kits gardent leur rendu de secours. Les poses restent statiques, sans cycle de tir ni huit directions.";
  }
  $("source-work").textContent=e.sourceWork??e.work??e.source??e.origin??"voir la fiche de production";
  $("pose-caption").textContent=e.displayOnly?"Modèle d’inspection":["authored_interactive_prop_state","authored_floor_prop_state"].includes(e.runtimeUse)?"État "+propStateLabel:e.runtimeUse==="authored_static_obstacle"?"Pile de fret · fixe":e.runtimeUse==="authored_architecture_face"?"Module architectural · face sud":"Pose initiale";
  const uses={authored_floor_prop_state:"Clapet raccordé · au sol · état "+propStateLabel,authored_static_obstacle:"Fret raccordé · profondeur des acteurs",authored_interactive_prop_state:"Objet interactif raccordé · état "+propStateLabel,authored_architecture_face:"Parement sud raccordé · profondeur du terrain",authored_vehicle_renderer:"Véhicule raccordé · vue "+vehicleDirection+" "+vehicleState,authored_environment_renderer:"Structure de refroidissement raccordée · trois quarts",briefing:"Illustration du briefing du Derelict",authored_film_renderer:"Cycles de créature dédiés dans le jeu",existing_animated_weapon:"Galerie · couches d’arme animées existantes en jeu",gallery_existing_mount:"Galerie · engin monté existant en jeu",gallery_existing_effect:"Galerie · effet au sol existant en jeu"};
  $("runtime-use").textContent=uses[e.runtimeUse]??(e.displayOnly?"Galerie d’inspection":e.category==="prop"?"Décor ou objet raccordé":"Rendu raccordé · animations à compléter");
  if(e.runtimeUse==="authored_hero_loadout")$("runtime-use").textContent="Opérateur raccordé · kit "+(e.heroWeaponId==="weapon_m41a"?"M41A":e.heroWeaponId==="weapon_cattle_prod"?"aiguillon électrique":"mines au sol");
  if(individualSpriteForView(e.subjectId??id,e.projection??"topdown")?.supersedesView===id)$("runtime-use").textContent="Vue historique conservée ; la mission utilise la tenue actuelle.";
  $("source-link").href=e.src;$("file-size").textContent=ready?resource.image.naturalWidth+" × "+resource.image.naturalHeight+" px":"—";
  $("inspection-status").textContent=id+" · "+(ready?"image chargée · ancrage et ratio conservés":resource?.failed?"chargement impossible · le jeu conserve son rendu de secours":"chargement de l’image…");
  const aspect=ready?resource.image.naturalHeight/resource.image.naturalWidth:1,anchorY=e.anchor?.[1]??.5,sideExtent=Math.max(e.anchor?.[0]??.5,1-(e.anchor?.[0]??.5));
  const room=(height,y)=>Math.min(y/Math.max(.01,anchorY),(height-y)/Math.max(.01,1-anchorY))/aspect;
  const x=main.width*.5,y=main.height*(oblique?(e.category==="vehicle"?.58:.82):.55);
  const previewWidth=Math.min(baseWidth(e)*Number($("zoom").value),main.width*.75,main.width*.47/sideExtent,room(main.height,y)*.94);
  $("zoom-label").textContent="×"+Number((previewWidth/baseWidth(e)).toFixed(2));
  drawIndividualResource(main.ctx,resource,{x,y,heading,width:previewWidth});
  if ($("show-pivot").checked) anchor(main.ctx,x,y);
  small.ctx.font="11px monospace";small.ctx.textAlign="center";small.ctx.fillStyle="#cfdfca";
  const py=small.height*(oblique?(e.category==="vehicle"?.60:.85):.56),maxMultiple=Math.min(2,(small.width/6-7)/sideExtent/baseWidth(e),room(small.height-20,py-20)/baseWidth(e)*.94);
  for (const [i,multiple] of [maxMultiple*.5,maxMultiple*.75,maxMultiple].entries()) {
    const px=small.width*(i+.5)/3;
    small.ctx.fillText("×"+Number(multiple.toFixed(2)),px,17);drawIndividualResource(small.ctx,resource,{x:px,y:py,heading,width:baseWidth(e)*multiple});
    if ($("show-pivot").checked) anchor(small.ctx,px,py);
  }
  if (resource && !ready && !resource.failed) pending=requestAnimationFrame(paint);
}
function populate(preferred) {
  const preferredSubject=INDIVIDUAL_SPRITES[preferred]?.subjectId??preferred;
  select.replaceChildren();
  for (const [id,e] of entries.filter(([id,e])=>(category.value==="all"||e.category===category.value)&&(batch.value==="all"||Object.hasOwn(INDIVIDUAL_SPRITE_BATCHES[batch.value]??{},id))&&(viewFilter.value==="all"||(e.projection==="high-oblique"?"three-quarter":e.projection)===viewFilter.value))) select.add(new Option(name(id,e)+" · "+(e.projection==="topdown"?"zénithale":"3/4"),id));
  if ([...select.options].some(o=>o.value===preferred)) select.value=preferred;
  else {
    const options=[...select.options],previousProjection=INDIVIDUAL_SPRITES[preferred]?.projection;
    const projection=viewFilter.value==="all"?(previousProjection==="high-oblique"?"three-quarter":previousProjection):viewFilter.value;
    const active=projection?individualSpriteForView(preferredSubject,projection):null;
    const sameSubject=options.find(o=>o.value===active?.id)??options.find(o=>(INDIVIDUAL_SPRITES[o.value].subjectId??o.value)===preferredSubject);
    if(sameSubject)select.value=sameSubject.value;
  }
  $("previous").disabled=$("next").disabled=!select.options.length;
  paint();
}
function move(delta) { if (!select.options.length)return;select.selectedIndex=(select.selectedIndex+delta+select.options.length)%select.options.length;paint(); }
category.addEventListener("change",()=>populate(select.value));select.addEventListener("change",paint);
batch.addEventListener("change",()=>populate(select.value));
viewFilter.addEventListener("change",()=>populate(select.value));
for (const id of ["zoom","heading","show-pivot"]) $(id).addEventListener("input",paint);
$("previous").onclick=()=>move(-1);$("next").onclick=()=>move(1);
window.addEventListener("resize",paint);
window.addEventListener("focus",()=>missions.refresh());
window.addEventListener("storage",event=>{if(event.key===PROFILE_KEY||event.key===null)missions.refresh();});
const query = new URLSearchParams(location.search);
if (Object.hasOwn(INDIVIDUAL_SPRITE_BATCHES,query.get("lot"))) batch.value=query.get("lot");
if(["topdown","three-quarter"].includes(query.get("vue")))viewFilter.value=query.get("vue");
populate(query.get("sprite"));
