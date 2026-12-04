import {prop,mark,point,sector,inside,link} from "./world-site-layout.mjs";

// Distances and playable layout are an interpretation for this expedition.
// Survey equipment and the silica front belong to LV-223, in 2093.
const airlock=inside("prom-airlock","Prometheus · Sas de sortie","ship",28,21,
  [[2,3,18,15],[20,7,7,7]],[
    prop("lv223_door",24,10,2,5),prop("lv223_tripod",9,6,1.4,1.4)
  ],[mark(7,9,"Baie de retour"),mark(24,10,"Rampe extérieure")]);
airlock.surface="lv223_deck";

const basin=sector("prom-basin","Vallée des tertres","tundra",true,166,100,
  [[43,27,8,16],[75,50,13,11],[103,21,14,12],[137,22,27,36],[32,76,22,12]],[
    prop("lv223_pyramid",150.5,40,27,36),prop("lv223_tripod",35,58,1.2,1.2)
  ],[mark(17,65,"Rampe du Prometheus"),mark(50,48,"Sous le vent du premier éperon"),
    mark(84,66,"Repli rocheux"),mark(115,39,"Abri de la crête"),mark(136,56,"Porche du tertre")]);
basin.surface="lv223_scree";
// These collision footprints are already represented by their painted props.
basin.scenicWalls=new Set([basin.walls[3]]);
const galleries=inside("prom-gallery","Pyramide · Galerie annulaire","derelict",72,51,
  [[2,21,15,10],[14,11,7,29],[18,9,37,7],[18,35,37,7],[50,10,8,31],[55,20,15,10]],[
    prop("lv223_door",65,25,3,6),prop("lv223_tripod",24,12,1.2,1.2)
  ],[mark(6,26,"Porche de la pyramide"),mark(30,13,"Bifurcation des galeries"),mark(54,27,"Seuil de la chambre")]);
galleries.surface="lv223_stone";
const urns = [];
for(const y of [13,20,31,38])for(const x of [18,25,33,40])urns.push(prop("lv223_urn",x,y,1.1,1.1));
const chamber=inside("prom-chamber","Chambre des ampoules","derelict",55,51,
  [[2,22,13,7],[12,6,32,39],[42,17,10,18]],
  [...urns,prop("lv223_head",47,24,7,10),prop("lv223_door",8,25,2,6)],
  [mark(7,26,"Seuil monumental"),mark(35,25,"Perspective de la tête sculptée")],[],
  [[44,20,6,8],...urns.map(p=>[p.x-.42,p.y-.42,.84,.84])]);
chamber.surface="lv223_chamber";
chamber.scenicWalls=new Set(chamber.walls.slice(-1-urns.length));
link(airlock,[24,10,-2,0],basin,[17,65,3,0],"Descendre dans la vallée","Revenir au sas");
link(basin,[135,58,-2,1],galleries,[6,26,3,0],"Entrer sous le tertre","Regagner la vallée");
link(galleries,[66,25,-3,0],chamber,[7,26,3,0],"Entrer dans la chambre","Regagner les galeries");

export const prometheus = {
  id:"lv223",name:"LV-223 · Prometheus",
  description:"2093. Calibrez le relevé en surface, cartographiez la galerie, puis observez les ampoules à distance. La sonde révèle les abris sur le chemin du retour.",
  start:point(airlock,8,11),zones:[airlock,basin,galleries,chamber],vehicles:[],
  objectives:[point(basin,36,56,"Calibrer le relevé topographique"),point(galleries,30,13,"Enregistrer le profil de la galerie"),
    point(chamber,39,25,"Documenter les ampoules à distance")],
  extraction:point(airlock,7,9,"Refermer le sas du Prometheus"),
  survey:{surface:basin.id,warning:8,burst:13,cycle:32,scanRange:38,shelters:[
    {x:17,y:65,r:9},{x:50,y:48,r:9},{x:84,y:66,r:9},{x:115,y:39,r:8},{x:135,y:58,r:8}
  ]}
};

export function stormConditions(world,s) {
  const survey=world.survey;
  if(!survey || s.zone!==survey.surface || s.survey.stormAt===null)return "calm";
  const elapsed=s.time-s.survey.stormAt;
  if(elapsed<survey.warning)return "warning";
  if((elapsed-survey.warning)%survey.cycle>=survey.burst)return "lull";
  return survey.shelters.some(p=>Math.hypot(p.x-s.player.x,p.y-s.player.y)<=p.r)?"sheltered":"exposed";
}

export function validSurveySave(world,s) {
  const v=s.survey;
  if(!v || !Number.isFinite(v.scannedAt) || v.scannedAt>s.time || v.scannedAt< -100 ||
     !s.checked.every((value,i)=>value===i))return false;
  if(v.scannedAt>=0){
    const zone=world.zones.find(z=>z.id===v.origin?.zone), o=v.origin;
    if(!zone || !Number.isFinite(o.x) || !Number.isFinite(o.y) || !Number.isFinite(o.heading) ||
       o.x<0 || o.x>zone.w || o.y<0 || o.y>zone.h)return false;
  } else if(v.origin!==null)return false;
  const chamberDocumented=s.checked.length===world.objectives.length;
  if(v.stormAt===null)return !chamberDocumented;
  return chamberDocumented && Number.isFinite(v.stormAt) && v.stormAt>=0 && v.stormAt<=s.time;
}

export function surveySprite(player) {
  const phase=player.moving?Math.floor(player.stride/10)%4:0;
  const pose=phase===1?"step_a":phase===3?"step_b":"idle";
  const dx=Math.cos(player.heading),dy=Math.sin(player.heading);
  const vertical=Math.abs(dy)>Math.abs(dx);
  const view=vertical?(dy<0?"north_":"south_"):"";
  return {key:"lv223_suit_"+view+pose,mirror:!vertical && dx<0};
}

export function drawSurveyCrew(ctx,s,art) {
  const {key,mirror}=surveySprite(s.player), im=art.props[key];
  ctx.save();
  if(mirror)ctx.scale(-1,1);
  if(im?.complete&&im.naturalWidth)ctx.drawImage(im,-1.05,-1.95,2.1,2.1);
  else {ctx.fillStyle="#6e8497";ctx.beginPath();ctx.ellipse(0,0,.41,.30,0,0,Math.PI*2);ctx.fill();}
  ctx.restore();
}

// Distance along a mapping beam to the first face in the walkable geometry.
export function probeRange(zone,p,angle,max) {
  const dx=Math.cos(angle), dy=Math.sin(angle);
  let nearest=max;
  for(const [x,y,w,h] of zone.walls){
    let enter=0,leave=nearest;
    for(const [start,dir,min,size] of [[p.x,dx,x,w],[p.y,dy,y,h]]){
      if(Math.abs(dir)<1e-9){
        if(start<min || start>min+size){leave=-1;break;}
      } else {
        const a=(min-start)/dir, b=(min+size-start)/dir;
        enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b));
      }
    }
    if(leave>=enter)nearest=enter;
  }
  return nearest;
}

// A short-range topographic sweep makes the shelter boundaries legible during the return.
export function drawSurveyField(ctx,world,s,c,lowFx) {
  const elapsed=s.time-s.survey.scannedAt, p=s.survey.origin, range=world.survey.scanRange;
  ctx.save();
  if(p?.zone===s.zone && elapsed>=0 && elapsed<2.4){
    const front=Math.min(range,(elapsed+.04)*45);
    ctx.lineWidth=1.3/c.scale;ctx.strokeStyle="rgba(241,105,72,.62)";
    const zone=world.zones.find(z=>z.id===s.zone);
    if(!lowFx){
      const a=p.heading+elapsed*3.4, tip=probeRange(zone,p,a,front);
      const tx=p.x+Math.cos(a)*tip, ty=p.y+Math.sin(a)*tip;
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(tx,ty);ctx.stroke();
      ctx.fillStyle="#ffbb8d";ctx.beginPath();ctx.arc(tx,ty,.12,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle="#9caaa7";ctx.beginPath();ctx.arc(p.x,p.y,.19,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#ff7251";ctx.beginPath();ctx.arc(p.x+.06,p.y,.085,0,Math.PI*2);ctx.fill();
    if(s.zone===world.survey.surface){
      ctx.setLineDash([1,1]);
      for(const h of world.survey.shelters)if(Math.hypot(h.x-p.x,h.y-p.y)-h.r<=front){
        ctx.strokeStyle="rgba(157,219,209,.88)";ctx.beginPath();ctx.arc(h.x,h.y,h.r,0,Math.PI*2);ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  }
  const condition=stormConditions(world,s);
  if(!lowFx && (condition==="exposed"||condition==="sheltered")){
    ctx.fillStyle=condition==="exposed"?"rgba(143,128,110,.12)":"rgba(143,128,110,.055)";
    ctx.fillRect(c.x,c.y,c.w,c.h);
    const wrap=(n,m)=>((n%m)+m)%m;
    ctx.lineWidth=.7/c.scale;ctx.strokeStyle="rgba(216,200,168,.46)";ctx.beginPath();
    for(let i=0;i<42;i++){
      const x=c.x+wrap(i*13.7+s.time*24-c.x,c.w);
      const y=c.y+wrap(i*i*3.1+s.time*3-c.y,c.h);
      ctx.moveTo(x,y);ctx.lineTo(x+.72,y+.09);
    }
    ctx.stroke();
  }
  ctx.restore();
}
