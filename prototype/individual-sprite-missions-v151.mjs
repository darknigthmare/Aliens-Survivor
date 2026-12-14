// Navigation metadata for the workshop. These destinations read the existing
// gameplay rosters; they neither introduce a spawn nor change its probability.
import {ROSTER_IDS,FILM_SURVIVALS} from "./franchise-roster.mjs";
import {CASTE_IDS,CASTE_ARCHIVE} from "./castes-v142.mjs";
import {LOT2_CASTE_IDS,LOT2_ARCHIVE} from "./contenu-lot2-v142.mjs";
import {LOT3_CASTE_IDS,LOT3_ARCHIVE,LOT3_PNJ_BY_ID} from "./contenu-lot3-v142.mjs";
import {LOT4_CASTE_IDS,LOT4_ARCHIVE,LOT4_PNJ_BY_ID} from "./contenu-lot4-v143.mjs";
import {FACTION_SQUADS} from "./archetypes-v142.mjs";
import {V148_ACTIVE_HORDE,V148_ARCHIVE} from "./contenu-v148.mjs";
import {V155_ACTIVE_HORDE,V155_ARCHIVE} from "./contenu-v155.mjs";
import {V156_ACTIVE_HORDE,V156_ARCHIVE} from "./contenu-v156.mjs";
import {V160_ACTIVE_HORDE,V160_ARCHIVE} from "./contenu-v160.mjs";
import {SURVIVAL} from "./survival.mjs";
import {missionAccess,worldAccess} from "./progression.mjs";
import {missionView} from "./mission-projection.mjs";

const labels={mission_salvage:"Archives · simulation",mission_extract:"Extraction",mission_survival:"Survie",mission_hangar_patrol:"Patrouille du hangar",mission_containment:"Confinement",mission_survival_derelict:"Survie du Derelict"};
const time=seconds=>`${Math.floor(seconds/60)} min ${String(seconds%60).padStart(2,"0")}`;
const mission=(id,note,extra={})=>({id,kind:"mission",label:FILM_SURVIVALS[id]?.label??labels[id]??id,note,...extra});
const world=(id,label,note,extra={})=>({id,kind:"world",label,note,...extra});
const factionMembers=new Set(Object.values(FACTION_SQUADS).flatMap(s=>s.members));

function enemyMissions(subject){
  const routes=[];
  for(const [id,film] of Object.entries(FILM_SURVIVALS)){
    const presence=film.horde.find(row=>row.type===subject);
    if(presence)routes.push(mission(id,`Horde : éligible dès ${time(presence.from)}.`,{from:presence.from,role:"horde"}));
    else if(`fr_${film.boss.look}`===subject)routes.push(mission(id,`Apparence du chef final à ${time(SURVIVAL.bossAt)}.`,{from:SURVIVAL.bossAt,role:"boss_skin"}));
  }
  let from=null,role="archive_pool";
  if(ROSTER_IDS.includes(subject)||factionMembers.has(subject))from=45;
  else for(const [ids,seconds] of [[CASTE_IDS,CASTE_ARCHIVE.from],[LOT2_CASTE_IDS,LOT2_ARCHIVE.from],[LOT3_CASTE_IDS,LOT3_ARCHIVE.from],[LOT4_CASTE_IDS,LOT4_ARCHIVE.from],[V148_ACTIVE_HORDE,V148_ARCHIVE.guardianFrom],[V155_ACTIVE_HORDE,V155_ARCHIVE.from],[V156_ACTIVE_HORDE,V156_ARCHIVE.from],[V160_ACTIVE_HORDE,V160_ARCHIVE.from]]){
    if(ids.includes(subject)){from=seconds;break;}
  }
  if(from!==null){
    if(factionMembers.has(subject))role="faction_squad";
    routes.push(mission("mission_salvage",`${role==="faction_squad"?"Escouades":"Rencontres"} aléatoires ${from===45?"après":"dès"} ${time(from)}.`,{from,role}));
  }
  return routes;
}

export function spriteMissionPresence(entry){
  if(!entry)return {subjectId:null,artUse:"missing",routes:[],note:"Aucun sprite sélectionné."};
  const subject=entry.subjectId??entry.id;
  const artUse=entry.displayOnly?(entry.runtimeUse==="briefing"?"briefing":"inspection_only"):"runtime_pose";
  let routes=[],note="Les apparitions dépendent de la mission et de son déroulement ; aucune rencontre n’est garantie au lancement.";
  if(entry.category==="enemy")routes=enemyMissions(subject);
  else if(entry.category==="npc"){
    const npc=LOT3_PNJ_BY_ID[subject]??LOT4_PNJ_BY_ID[subject];
    if(npc?.coded)routes=npc.contracts.map(id=>mission(id,"Rencontre choisie par la mission, selon son tirage et les conditions du terrain.",{role:"npc"}));
    const civilians={
      world_civilian_mina:["hadley","Expédition · Hadley’s Hope","Mina : balise sur la piste, à l’est du point de départ."],
      world_civilian_ivo:["hadley","Expédition · Hadley’s Hope","Ivo : tour de contrôle, après lecture de sa balise."],
      world_civilian_elio:["fury161","Expédition · Fiorina 161","Elio : piste des derricks, après lecture de sa balise."],
      world_civilian_sora:["planet4","Expédition · Planète 4","Sora : près des blés, après lecture de sa balise."]
    };
    if(civilians[subject])routes=[world(...civilians[subject],{role:"rescue"})];
  }else if(entry.category==="hero"||entry.category==="weapon"){
    note=entry.category==="hero"?"Dans Pause → Déploiement, sélectionner l’arme compatible puis cet opérateur. Les conditions de déblocage restent appliquées.":"Dans Pause → Déploiement, sélectionner cette arme. Les restrictions d’équipement et les déblocages restent appliqués.";
    routes=[mission("mission_salvage",note,{role:"loadout"})];
  }else if(entry.category==="vehicle"){
    if(entry.facing==="west"&&(subject==="vehicle_ud4l"||subject==="vehicle_m577"))routes=[world("hadley","Expédition · Hadley’s Hope",subject==="vehicle_m577"?"APC M577 pilotable : flanc ouest en conduite ou à l’arrêt, cap ouest ±7,5°. Les autres directions utilisent leur pose dédiée ou le rendu dorsal.":entry.landedOnly?"Cheyenne pilotable depuis la plateforme : train sorti au sol, cap ouest ±7,5°. Le vol possède sa propre vue.":"Cheyenne pilotable depuis la plateforme : train rentré en vol, cap ouest ±7,5°. La pose au sol possède sa propre vue.",{role:"vehicle"})];
    else if(subject==="vehicle_ud4l")routes=[world("hadley","Expédition · Hadley’s Hope",entry.landedOnly?"Cheyenne pilotable depuis la plateforme : train sorti au sol, cap est ±7,5°. Les autres directions et le vol utilisent leur pose dédiée ou le rendu dorsal.":"Cheyenne pilotable depuis la plateforme : train rentré en vol, cap est ±7,5°. Les autres directions et la pose au sol utilisent leur pose dédiée ou le rendu dorsal.",{role:"vehicle"})];
    else if(subject==="vehicle_m577")routes=[world("hadley","Expédition · Hadley’s Hope","APC M577 pilotable : flanc est en conduite ou à l’arrêt, cap est ±7,5°. Les autres directions utilisent leur pose dédiée ou le rendu dorsal.",{role:"vehicle"})];
  }else if(entry.category==="prop"){
    if(subject==="prop_containment_vent")routes=[mission("mission_containment","Clapet affleurant du conduit : ouvert au départ, fermé par l’interaction de confinement. Son corps reste au sol sous les acteurs ; la vue zénithale garde les deux dessins V109.",{role:"floor_prop"})];
    else if(subject==="prop_freight_stack")routes=["mission_extract","mission_salvage","mission_hangar_patrol"].map(id=>mission(id,"Deux piles de fret fixes sur le quai. La palette reste dans son emprise bloquée de trois cases sur trois et son volume suit la profondeur des acteurs. La vue zénithale garde le dessin V114.",{role:"static_obstacle"}));
    else if(subject==="prop_colony_relay")routes=["mission_extract","mission_salvage","mission_hangar_patrol"].map(id=>mission(id,"Relais de la colonie : le même terminal passe de veille à actif après interaction. Sa vue trois quarts suit cet état ; la vue zénithale garde le dessin V113.",{role:"interactive_prop"}));
    else if(subject==="prop_archive_case")routes=["mission_extract","mission_salvage"].map(id=>mission(id,"Caisse d’archives : son couvercle s’ouvre après récupération. Sa vue trois quarts suit cet état ; la vue zénithale garde le dessin V113.",{role:"interactive_prop"}));
    else if(subject==="prop_evolution_chest")routes=["mission_extract","mission_salvage","mission_survival"].map(id=>mission(id,"Coffre d’évolution : apparaît après un drop d’élite ou de boss. L’état ouvert accompagne seulement un choix de récompense en attente ; une récompense immédiate retire le coffre. La vue zénithale garde le dessin V113.",{role:"interactive_prop"}));
    else if(subject==="prop_field_case")routes=["mission_extract","mission_salvage","mission_survival"].map(id=>mission(id,"Mallette de terrain : poser avec H ou l’action médicale. Elle s’ouvre après son déploiement tant qu’il reste des soins, se ferme une fois vide et disparaît du sol quand elle est reprise. La vue zénithale garde les dessins V120.",{role:"interactive_prop"}));
    else if(subject==="prop_hadley_uplink")routes=[world("hadley","Expédition · Hadley’s Hope","Tour de liaison, au nord-ouest de la colonie, près de la zone de trafic. La vue choisie suit celle de la mission.",{role:"scenery"})];
    else if(subject==="prop_aps_cooling_tower")routes=[world("hadley","Expédition · Hadley’s Hope","Structure de refroidissement sur le processeur atmosphérique, au sud de la colonie. Décor trois quarts ; la vue zénithale garde le bâtiment dorsal existant.",{role:"scenery"})];
    else if(subject.startsWith("prop_base_generator"))routes=[world("hadley","Campagne · Hadley’s Hope","Générateur principal à l’ouest de la plateforme ; l’état détruit dépend des dégâts subis.",{campaign:true,role:"scenery"})];
    else if(subject.startsWith("prop_engineer_"))routes=["mission_survival_p12","mission_survival_c17"].map(id=>mission(id,"Décor des quartiers à architecture Ingénieur, à mesure de leur ouverture.",{role:"scenery"}));
    else if(subject.startsWith("prop_derelict_")||subject==="prop_space_jockey")routes=[mission("mission_survival_derelict",subject==="prop_space_jockey"?"Salle du pilote, après ouverture de son quartier.":subject==="prop_derelict_exterior"?"Illustration du briefing du contrat ; ce PNG n’est pas un obstacle de terrain.":"Sols et murs des galeries de l’épave, à mesure de leur ouverture.",{role:artUse==="briefing"?"briefing":"scenery"})];
  }
  if(artUse==="inspection_only")note="Ce PNG reste un modèle d’inspection. La mission utilise son rendu dédié existant ; ouvrir la mission ne remplace pas ce rendu par l’image de l’atelier.";
  return {subjectId:subject,artUse,routes,note:routes.length?note:"Aucune présence jouable déclarée pour ce sujet ; aucun lien de mission n’est inventé."};
}

export function spriteDestinationAccess(route,profile){
  if(!route)return {allowed:false,reason:"Aucune mission sélectionnée."};
  return route.kind==="world"?worldAccess(profile,route.id):missionAccess(profile,route.id);
}

export function spriteDestinationHref(route,projection,{missionPage="./index.html",worldPage="./expedition.html"}={}){
  if(!route)return null;
  const query=new URLSearchParams(route.kind==="world"?{monde:route.id}:{contrat:route.id});
  if(route.campaign)query.set("campagne","1");
  query.set("vue",missionView(projection==="high-oblique"?"three-quarter":projection));
  return (route.kind==="world"?worldPage:missionPage).split(/[?#]/)[0]+"?"+query;
}

// Small DOM adapter, shared by the real gallery and the integration tests. Only
// the local profile is read; the gallery never changes progression or a save.
export function bindSpriteMissionAccess({select,description,status,missionLink,worldLink,getProfile}){
  const pages={missionPage:missionLink.getAttribute?.("href")??"./index.html",worldPage:worldLink.getAttribute?.("href")??"./expedition.html"};
  let current=null,presence=spriteMissionPresence(null),subject=null;
  const refresh=()=>{
    const route=presence.routes.find(row=>`${row.kind}:${row.id}`===select.value);
    const gate=spriteDestinationAccess(route,getProfile());
    description.textContent=route&&route.note!==presence.note?`${route.note} ${presence.note}`:presence.note;
    status.textContent=route?(gate.allowed?"Mission accessible avec ce profil.":gate.reason):"";
    for(const [kind,link] of [["mission",missionLink],["world",worldLink]]){
      link.hidden=route?.kind!==kind;
      link.setAttribute?.("aria-disabled",String(!gate.allowed));
      link.textContent=gate.allowed?"Ouvrir cette mission ↗":"Mission verrouillée";
      if(route?.kind===kind&&gate.allowed)link.href=spriteDestinationHref(route,current?.projection,pages);
      else link.removeAttribute("href");
    }
  };
  select.addEventListener("change",refresh);
  for(const link of [missionLink,worldLink])link.addEventListener("click",event=>{
    const route=presence.routes.find(row=>`${row.kind}:${row.id}`===select.value);
    if(!spriteDestinationAccess(route,getProfile()).allowed){event.preventDefault();refresh();}
  });
  return {refresh,show(entry){
    if(current===entry)return;
    current=entry;presence=spriteMissionPresence(entry);
    const previous=subject===presence.subjectId?select.value:null;subject=presence.subjectId;
    select.replaceChildren();
    for(const route of presence.routes)select.add(new Option(route.label,`${route.kind}:${route.id}`));
    if(previous&&presence.routes.some(route=>`${route.kind}:${route.id}`===previous))select.value=previous;
    select.disabled=!presence.routes.length;
    refresh();
  }};
}
