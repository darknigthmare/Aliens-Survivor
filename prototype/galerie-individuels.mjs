import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {loadIndividualSprite,individualSpriteReady,drawIndividualResource} from "./individual-sprites-v145.mjs";

const $ = id => document.getElementById(id);
const select = $("sprite"), category = $("category"), batch = $("batch"), canvas = $("specimen"), sheet = $("contact-sheet");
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
  if (!e) { $("specimen-name").textContent="Aucun sprite dans cette famille";$("inspection-status").textContent="Le catalogue ne contient pas encore d’export pour cette sélection.";return; }
  const resource=loadIndividualSprite(id), ready=individualSpriteReady(resource), heading=Number($("heading").value)*Math.PI/180;
  $("specimen-name").textContent=name(id,e); $("zoom-label").textContent="×"+$("zoom").value; $("heading-label").textContent=$("heading").value+"°";
  $("catalog-count").textContent=entries.length+" entrées";$("projection").textContent=e.projection??"à confirmer";
  $("source-work").textContent=e.sourceWork??e.work??e.source??e.origin??"voir la fiche de production";
  $("pose-caption").textContent=e.displayOnly?"Modèle d’inspection":"Pose initiale";
  const uses={briefing:"Illustration du briefing du Derelict",authored_film_renderer:"Cycles de créature dédiés dans le jeu",existing_animated_weapon:"Galerie · couches d’arme animées existantes en jeu",gallery_existing_mount:"Galerie · engin monté existant en jeu",gallery_existing_effect:"Galerie · effet au sol existant en jeu"};
  $("runtime-use").textContent=uses[e.runtimeUse]??(e.displayOnly?"Galerie d’inspection":e.category==="prop"?"Décor ou objet raccordé":"Rendu raccordé · animations à compléter");
  $("source-link").href=e.src;$("file-size").textContent=ready?resource.image.naturalWidth+" × "+resource.image.naturalHeight+" px":"—";
  $("inspection-status").textContent=id+" · "+(ready?"image chargée · ancrage et ratio conservés":resource?.failed?"chargement impossible · le jeu conserve son rendu de secours":"chargement de l’image…");
  const x=main.width*.5,y=main.height*.55;
  drawIndividualResource(main.ctx,resource,{x,y,heading,width:Math.min(baseWidth(e)*Number($("zoom").value),main.width*.75)});
  if ($("show-pivot").checked) anchor(main.ctx,x,y);
  small.ctx.font="11px monospace";small.ctx.textAlign="center";small.ctx.fillStyle="#cfdfca";
  for (const [i,multiple] of [1,1.5,2].entries()) {
    const px=small.width*(i+.5)/3,py=small.height*.56;
    small.ctx.fillText("×"+multiple,px,17);drawIndividualResource(small.ctx,resource,{x:px,y:py,heading,width:baseWidth(e)*multiple});
    if ($("show-pivot").checked) anchor(small.ctx,px,py);
  }
  if (resource && !ready && !resource.failed) pending=requestAnimationFrame(paint);
}
function populate(preferred) {
  select.replaceChildren();
  for (const [id,e] of entries.filter(([id,e])=>(category.value==="all"||e.category===category.value)&&(batch.value==="all"||Object.hasOwn(INDIVIDUAL_SPRITE_BATCHES[batch.value],id)))) select.add(new Option(name(id,e),id));
  if ([...select.options].some(o=>o.value===preferred)) select.value=preferred;
  $("previous").disabled=$("next").disabled=!select.options.length;
  paint();
}
function move(delta) { if (!select.options.length)return;select.selectedIndex=(select.selectedIndex+delta+select.options.length)%select.options.length;paint(); }
category.addEventListener("change",()=>populate(select.value));select.addEventListener("change",paint);
batch.addEventListener("change",()=>populate(select.value));
for (const id of ["zoom","heading","show-pivot"]) $(id).addEventListener("input",paint);
$("previous").onclick=()=>move(-1);$("next").onclick=()=>move(1);
window.addEventListener("resize",paint);
const query = new URLSearchParams(location.search);
if (Object.hasOwn(INDIVIDUAL_SPRITE_BATCHES,query.get("lot"))) batch.value=query.get("lot");
populate(query.get("sprite"));
