import test from "node:test";
import assert from "node:assert/strict";
import {drawIndividualWall} from "./individual-scenery-v145.mjs";
import {drawSamples} from "./survival-samples.mjs";
import {groundScale,setContextProjection} from "./mission-projection.mjs";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {spriteMissionPresence,spriteDestinationHref,bindSpriteMissionAccess} from "./individual-sprite-missions-v151.mjs";
import {newProfile} from "./meta.mjs";
import {ARCHIVE_ROSTER,FILM_SURVIVALS,filmType,archiveRosterType} from "./franchise-roster.mjs";
import {LOT3_CASTE_IDS,LOT3_ARCHIVE,lot3ArchiveType} from "./contenu-lot3-v142.mjs";
import {LOT4_CASTE_IDS,LOT4_ARCHIVE,lot4ArchiveType} from "./contenu-lot4-v143.mjs";
import {newCivilians} from "./world-civilians.mjs";
import {otherWorlds} from "./world-sites.mjs";

const canvasContext=()=>{
  const calls=[];
  const ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage","beginPath","rect","clip","fillRect"].map(name=>[name,(...args)=>calls.push([name,...args])]));
  return {ctx,calls};
};

test("a loaded dorsal wall cannot suppress the three-quarter procedural wall fallback",t=>{
  const original=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=true;this.naturalWidth=256;this.naturalHeight=256;}};
  t.after(()=>{if(original===undefined)delete globalThis.Image;else globalThis.Image=original;});
  for(const gram of [6,7]){
    const {ctx,calls}=canvasContext();
    setContextProjection(ctx,"topdown");
    assert.equal(drawIndividualWall(ctx,gram,32,32,1),true);
    assert.ok(calls.some(([name])=>name==="drawImage"));
    calls.length=0;setContextProjection(ctx,"three-quarter");
    assert.equal(drawIndividualWall(ctx,gram,32,32,1),false,"the caller must still draw its fallback wall");
    assert.deepEqual(calls,[],"do not black out a tile before discovering that its view is missing");
  }
});

test("sample culling includes the complete projected ground viewport without painting beyond it",t=>{
  const original=globalThis.document;
  const markerContext={...canvasContext().ctx,createRadialGradient:()=>({addColorStop(){}})};
  globalThis.document={createElement:()=>({getContext:()=>markerContext})};
  t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original;});
  for(const projection of ["topdown","three-quarter"]){
    const {ctx,calls}=canvasContext(),height=400,sy=groundScale(projection),x=25,y=60;
    const inside={x:100,y:y+(height-20)/sy},outside={x:100,y:y+(height+30)/sy};
    setContextProjection(ctx,projection);
    drawSamples(ctx,[inside,outside],x,y,600,height);
    const images=calls.filter(([op])=>op==="drawImage");
    assert.equal(images.length,1);
    assert.deepEqual(images[0].slice(2),[inside.x-10,inside.y-10]);
    if(projection==="three-quarter")assert.ok(inside.y>y+height+10,"regression point was incorrectly culled by the old screen-height bound");
  }
});

test("new castes inherit destinations from actual film and archive pools, including boss appearances",()=>{
  const verifiedArchiveSubjects=new Set();
  for(const subject of ["fr_bloodburster","fr_f97_facehugger","fr_f97_chestburster","fr_praetorian","fr_fte_crusher","fr_fte_synth_guardian"]){
    const presence=spriteMissionPresence({id:subject,category:"enemy",projection:"three-quarter"});
    const archive=presence.routes.find(route=>route.id==="mission_salvage");
    assert.ok(archive);
    for(const route of presence.routes.filter(route=>route.role==="horde")){
      assert.ok(FILM_SURVIVALS[route.id].horde.some(row=>row.type===subject&&row.from===route.from));
      let drawn=false;
      for(let roll=0;roll<1000;roll++)if(filmType(route.id,route.from,(roll+.5)/1000,0,20)===subject){drawn=true;break;}
      assert.ok(drawn,subject+" must be reachable by the actual film draw");
    }
    const ordinary=ARCHIVE_ROSTER.indexOf(subject);
    if(ordinary>=0){
      assert.equal(archive.from,45);
      assert.equal(archiveRosterType((ordinary+.5)/ARCHIVE_ROSTER.length,.4,46),subject);
      verifiedArchiveSubjects.add(subject);
    }else{
      const pool=[[LOT3_CASTE_IDS,LOT3_ARCHIVE,lot3ArchiveType],[LOT4_CASTE_IDS,LOT4_ARCHIVE,lot4ArchiveType]].find(([ids])=>ids.includes(subject));
      assert.ok(pool,subject+" must exercise a real archive provider, not skip its assertion");
      const [ids,rules,choose]=pool,roll=(ids.indexOf(subject)+.5)/ids.length,band=(rules.bandFrom+rules.bandTo)/2;
      assert.equal(archive.from,rules.from);
      assert.equal(choose(archive.id,roll,band,rules.from-.001),null,"not eligible before the declared archive threshold");
      assert.equal(choose(archive.id,roll,band,rules.from),subject);
      assert.equal(choose("mission_survival_f97",roll,band,rules.from),null,"archive-only variants stay out of film survival");
      verifiedArchiveSubjects.add(subject);
    }
  }
  assert.equal(verifiedArchiveSubjects.size,6);
  const offspring=spriteMissionPresence({id:"fr_offspring",category:"enemy"});
  assert.ok(offspring.routes.some(route=>route.id==="mission_survival_f24"&&route.role==="boss_skin"&&route.from===1440));
  assert.equal(archiveRosterType(.6,.01,46),"fr_offspring");
  assert.deepEqual(spriteMissionPresence({id:"fr_dd_titan",category:"enemy"}).routes,[],"an inactive prepared profile is not a playable destination");
  assert.deepEqual(spriteMissionPresence({id:"fr_invented_subject",category:"enemy"}).routes,[]);
});

test("runtime catalogue entries have evidenced routes and explicit inspection-only subjects may remain unrouted",()=>{
  for(const entry of Object.values(INDIVIDUAL_SPRITES)){
    const presence=spriteMissionPresence(entry);
    if(entry.displayOnly && !presence.routes.length){
      assert.equal(entry.runtimeUse,"inspection_only",entry.id+" must explicitly declare why it has no playable destination");
      assert.equal(presence.artUse,"inspection_only");
      assert.match(presence.note,/Aucune présence jouable déclarée/);
    }else assert.ok(presence.routes.length,entry.id+" needs an evidenced destination");
    assert.equal(presence.subjectId,entry.subjectId??entry.id);
    if(entry.displayOnly)assert.notEqual(presence.artUse,"runtime_pose",entry.id);
    for(const route of presence.routes){
      const href=spriteDestinationHref(route,entry.projection);
      const url=new URL(href,"https://example.test/prototype/");
      assert.equal(url.origin,"https://example.test");
      assert.equal(url.searchParams.get(route.kind==="world"?"monde":"contrat"),route.id);
      assert.equal(url.searchParams.get("vue"),entry.projection==="topdown"?"topdown":"three-quarter");
    }
  }
  for(const [world,id] of [[otherWorlds.find(w=>w.id==="fury161"),"elio"],[otherWorlds.find(w=>w.id==="planet4"),"sora"]]){
    assert.ok(newCivilians(world).some(person=>person.id===id));
    const route=spriteMissionPresence(INDIVIDUAL_SPRITES["world_civilian_"+id]).routes[0];
    assert.equal(route.id,world.id,"the rescue link must use the civilian's actual world");
  }
});

class Element extends EventTarget{
  constructor(href){super();this.attrs={};this.hidden=false;this.textContent="";if(href)this.attrs.href=href;}
  getAttribute(name){return this.attrs[name]??null;}
  setAttribute(name,value){this.attrs[name]=value;}
  removeAttribute(name){delete this.attrs[name];}
  get href(){return this.attrs.href;}set href(value){this.attrs.href=value;}
}
class Select extends Element{
  constructor(){super();this.options=[];this.value="";}
  replaceChildren(){this.options=[];this.value="";}
  add(option){this.options.push(option);if(this.options.length===1)this.value=option.value;}
}
test("the actual gallery access adapter preserves camera and offline filenames, refreshes locks and clears empty selections",t=>{
  const previous=globalThis.Option;
  globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;}};
  t.after(()=>{if(previous===undefined)delete globalThis.Option;else globalThis.Option=previous;});
  const profile=newProfile(),select=new Select(),description=new Element(),status=new Element();
  const missionLink=new Element("./Aliens-Survivor.html"),worldLink=new Element("./Aliens-Survivor-Expeditions.html");
  const adapter=bindSpriteMissionAccess({select,description,status,missionLink,worldLink,getProfile:()=>profile});
  const brute=INDIVIDUAL_SPRITES.fr_fte_pathogen_brute__three_quarter_east;
  adapter.show(brute);
  assert.equal(missionLink.href,undefined);assert.equal(missionLink.getAttribute("aria-disabled"),"true");
  assert.match(status.textContent,/deux chapitres/);
  profile.progression.grants.push("mode:archives");adapter.refresh();
  assert.equal(missionLink.href,"./Aliens-Survivor.html?contrat=mission_salvage&vue=three-quarter");
  assert.equal(missionLink.hidden,false);assert.equal(worldLink.hidden,true);
  profile.progression.grants=[];
  const click=new Event("click",{cancelable:true});missionLink.dispatchEvent(click);
  assert.equal(click.defaultPrevented,true,"a stale allowed link is rechecked at activation");
  assert.equal(missionLink.href,undefined);
  adapter.show(INDIVIDUAL_SPRITES.world_civilian_elio);
  assert.equal(worldLink.href,"./Aliens-Survivor-Expeditions.html?monde=fury161&vue=topdown");
  assert.equal(worldLink.hidden,false);assert.equal(missionLink.hidden,true);
  adapter.show(null);
  assert.equal(select.disabled,true);assert.equal(select.options.length,0);
  assert.equal(worldLink.href,undefined);assert.equal(missionLink.href,undefined);
});
