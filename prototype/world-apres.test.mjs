// BL-LORE-16/23 : carte de la campagne « Après ». Géométrie, classement, registre de données.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {APRES_ZONES,APRES_SORTIES,APRES_WORLDS,APRES_SQUAD,APRES_PALIERS,isApresWorld} from "./world-apres.mjs";
import {APRES_KEY} from "./campagne-apres-v142.mjs";
import {blocked,clearSight,getZone,routePortal,beginWorld} from "./world-engine.mjs";
import {FRAMES,missionFrame,frameOfLink,frameBanner,citesFilmCharacter} from "./mission-frame.mjs";
import {hadley} from "./world-hadley.mjs";
import {roles} from "./world-specialists.mjs";

const data=JSON.parse(readFileSync(new URL("../data/content-campagne-apres.v142.json",import.meta.url),"utf8"));
// Personnages jouables ou nommés du jeu sous licence de 2013 : aucun ne doit apparaître.
const GAME_2013=["Winter","O’Neal","O'Neal","Bella","Cruz","Reid","Keyes","Stone","Weyland","Hicks","Clarison"];
const texts=()=>[...APRES_ZONES.flatMap(z=>[z.name,...z.landmarks.map(l=>l.label),...z.portals.map(p=>p.label),...z.props.map(p=>p.label??"")]),
  ...APRES_SORTIES.flatMap(m=>[m.title,m.brief,...m.objectives.map(o=>o.label)]),
  ...APRES_WORLDS.flatMap(w=>[w.name,w.description,w.extraction.label]),...APRES_SQUAD,JSON.stringify(data)];

test("Trois secteurs reliés, déclarés ADAPTED, à vérifier, en BLOCKOUT",()=>{
  assert.deepEqual(APRES_ZONES.map(z=>z.id),["apres-hadley","apres-derelict","apres-sulaco"]);
  for(const z of APRES_ZONES){
    assert.equal(z.classification,"ADAPTED");
    assert.equal(z.verification,"à vérifier sur l'œuvre");
    assert.equal(z.visual,"BLOCKOUT");
    assert.ok(z.source);
    // Décors : formes simples sans image dédiée, ou aire de pose tracée par code.
    for(const p of z.props)assert.ok(p.kind.startsWith("blockout_")||p.kind==="landingPad",p.kind);
    assert.equal(z.enemies.length,0);
  }
  for(const from of APRES_ZONES)for(const to of APRES_ZONES)
    if(from!==to)assert.ok(routePortal(APRES_WORLDS[0],from.id,to.id),from.id+" → "+to.id);
});

test("Départ, accès, objectifs et extraction sont sur un sol libre et à portée d’interaction",()=>{
  for(const w of APRES_WORLDS){
    const free=p=>!blocked(getZone(w,p.zone),p.x,p.y,.43);
    assert.ok(free(w.start));assert.ok(free(w.extraction));
    for(const o of w.objectives)assert.ok(free(o),o.label);
    for(const z of w.zones)for(const p of z.portals){
      assert.ok(!blocked(z,p.x,p.y,.43),p.label);
      const dest=getZone(w,p.to),back=dest.portals.find(q=>q.to===z.id);
      assert.ok(!blocked(dest,p.exitX,p.exitY,.43),"arrivée "+p.label);
      // Arrivée à trois mètres de l’accès de retour, en vue directe.
      assert.ok(Math.hypot(back.x-p.exitX,back.y-p.exitY)<=3&&clearSight(dest,{x:p.exitX,y:p.exitY},back));
    }
    const s=beginWorld(w);
    assert.equal(s.squad.members.length,3);
    assert.deepEqual(s.squad.members.map(m=>m.name),[...APRES_SQUAD]);
    assert.equal(s.vehicles.length,1);
  }
});

test("Une sortie par secteur, objectifs propres, palier de horde croissant",()=>{
  assert.equal(APRES_WORLDS.length,3);
  assert.deepEqual(APRES_SORTIES.map(m=>m.secteur),APRES_ZONES.map(z=>z.id));
  APRES_WORLDS.forEach((w,i)=>{
    assert.equal(w.id,"apres-"+(i+1));assert.equal(w.site,"apres");assert.ok(isApresWorld(w.id));
    assert.deepEqual(w.apres,{sortie:i,palier:APRES_PALIERS[i]});
    assert.equal(w.objectives.length,2);
    assert.ok(w.objectives.every(o=>o.zone===APRES_SORTIES[i].secteur));
    assert.equal(w.extraction.zone,"apres-hadley");
    assert.ok(!w.horde,"la horde vient de l’état de campagne, pas de la règle d’Expédition de survie");
  });
  assert.ok(APRES_PALIERS.every((p,i)=>!i||p>APRES_PALIERS[i-1]));
  assert.ok(!isApresWorld("hadley"));
});

test("Cadre « Après le film » à l’entrée ; les cadres de Hadley sont inchangés",()=>{
  assert.equal(FRAMES.after.label,"Après le film");
  for(const w of APRES_WORLDS)assert.equal(missionFrame({world:w.id}),FRAMES.after);
  assert.equal(frameBanner(frameOfLink("?campagne=apres&monde=apres-2")),"Après le film");
  assert.equal(missionFrame({world:"hadley"}),FRAMES.film);
  assert.equal(missionFrame({world:"hadley",campaign:true}),FRAMES.before);
  assert.equal(missionFrame({world:"lv223"}),FRAMES.simulation);
});

test("Aucun personnage des œuvres dans les textes ; escouade aux noms inventés",()=>{
  for(const text of texts()){
    assert.equal(citesFilmCharacter(text),null,text.slice(0,80));
    for(const name of GAME_2013)assert.ok(!new RegExp("(?<![\\p{L}])"+name+"(?![\\p{L}])","u").test(text),name);
  }
  // Escouade distincte du détachement « Avant » de Hadley.
  for(const name of APRES_SQUAD)assert.ok(!roles.some(r=>r.name===name));
  assert.deepEqual(beginWorld(hadley).squad.members.map(m=>m.name),roles.slice(0,3).map(r=>r.name));
});

test("Le registre data/content-campagne-apres.v142.json décrit exactement le code",()=>{
  assert.equal(data.save_key,APRES_KEY);
  assert.deepEqual(data.frame,{id:FRAMES.after.id,label:FRAMES.after.label,period:data.frame.period});
  assert.deepEqual(data.sectors.map(z=>[z.id,z.name,z.source,z.classification,z.verification,z.visual,z.exterior,z.width,z.height,z.links]),
    APRES_ZONES.map(z=>[z.id,z.name,z.source,z.classification,z.verification,z.visual,z.exterior,z.w,z.h,z.portals.map(p=>p.to)]));
  assert.deepEqual(data.sorties.map(m=>[m.id,m.world,m.title,m.sector,m.palier,m.brief,m.objectives.map(o=>[o.label,o.zone,o.x,o.y]),m.extraction]),
    APRES_SORTIES.map((m,i)=>[m.id,APRES_WORLDS[i].id,m.title,m.secteur,APRES_PALIERS[i],m.brief,m.objectives.map(o=>[o.label,o.zone,o.x,o.y]),{...APRES_WORLDS[i].extraction}]));
  assert.deepEqual(data.squad.map(m=>[m.name,m.role,m.classification]),APRES_SQUAD.map((name,i)=>[name,roles[i].role,"ORI"]));
  assert.deepEqual(data.classification,{lieux:"film / jeu sous licence",scenario:"ORI",escouade:"ORI",objectifs:"ORI"});
});
