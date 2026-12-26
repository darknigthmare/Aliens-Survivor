import test from "node:test";
import assert from "node:assert/strict";
import {create} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {marineTorsoPose,marineTorsoImage,crewRecoil} from "./marine.mjs";
import {NOSTROMO_COSTUMES,marineAppearanceId,setNostromoCostume,nostromoCostumePreference,drawMarinePart,drawCarriedWeaponDetails} from "./marine-appearance.mjs";

const context=()=>{
  const calls=[];let depth=0;
  const g=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}})},{
    set(o,k,v){assert.ok(typeof v!=="number"||Number.isFinite(v),k);o[k]=v;return true},
    get(o,k){return o[k]??((...p)=>{assert.ok(p.filter(v=>typeof v==="number").every(Number.isFinite),k);if(k==="save")depth++;if(k==="restore")depth--;assert.ok(depth>=0);calls.push([k,...p])})}
  });return {g,calls,balanced:()=>assert.equal(depth,0)};
};
test("F79 costume choice is cosmetic, leaves the Marine identity and saved game unchanged",()=>{
  const run=create(1979,"weapon_nostromo_incinerator","mission_survival_f79","marine");
  const raw=serializeRun(run),original=structuredClone(run);
  try{
    assert.equal(Object.keys(NOSTROMO_COSTUMES).length,4);
    setNostromoCostume("");assert.equal(marineAppearanceId(run),"nostromo_dallas");
    for(const id of Object.keys(NOSTROMO_COSTUMES)){
      setNostromoCostume(id);assert.equal(nostromoCostumePreference(),id);
      assert.equal(marineAppearanceId(run),id);assert.equal(run.crewId,"marine");
      assert.equal(serializeRun(run),raw);assert.equal(marineAppearanceId(restoreRun(raw)),id);
      assert.deepEqual(run,original);
    }
  }finally{setNostromoCostume("")}
});
test("civilian preferences apply only to the generic F79 equipment and validate unknown choices",()=>{
  try{
    setNostromoCostume("nostromo_parker");
    assert.equal(marineAppearanceId({crewId:"marine",weaponId:"weapon_m41a"}),"marine");
    assert.equal(marineAppearanceId({crewId:"ellen_ripley",weaponId:"weapon_m240"}),"ellen_ripley");
    assert.equal(marineAppearanceId({crewId:"annalee_call",weaponId:"weapon_auriga_pistol"}),"annalee_call");
    assert.equal(marineAppearanceId({crewId:"marine",weaponId:"weapon_cattle_prod",costumeId:"nostromo_lambert"}),"nostromo_lambert");
    setNostromoCostume("__proto__");assert.equal(nostromoCostumePreference(),null);
    assert.equal(marineAppearanceId({crewId:"marine",weaponId:"weapon_cattle_prod"}),"nostromo_brett");
  }finally{setNostromoCostume("")}
});
test("all four civilian costumes compose once, preserve the source pixels and support eight headings",()=>{
  const old=globalThis.OffscreenCanvas,created=[];
  globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;this.c=context();created.push(this)}getContext(){return this.c.g}};
  try{
    const source={complete:true,naturalWidth:512},before=structuredClone(source),g=context();
    for(const id of Object.keys(NOSTROMO_COSTUMES))for(let i=0;i<8;i++)drawMarinePart(g.g,source,i*Math.PI/4,56,0,"torso","cattle_prod",id);
    assert.equal(created.length,4);assert.equal(g.calls.filter(c=>c[0]==="drawImage").length,32);
    assert.deepEqual(source,before);g.balanced();created.forEach(c=>c.c.balanced());
    assert.equal(new Set(created.map(c=>JSON.stringify(c.c.calls))).size,4);
  }finally{if(old===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=old}
});
test("Betty and Covenant choose distinct rest, fire and reload poses without legacy muzzle flashes",()=>{
  const images={service_pistol:{id:"pistol"},m41a:{id:"rifle"}};
  for(const [weapon,crew,mission,base,image] of [["weapon_auriga_pistol","annalee_call","mission_survival_f97","auriga_pistol","service_pistol"],["weapon_covenant_rifle","walter","mission_survival_c17","covenant_rifle","m41a"]]){
    const run=create(1979,weapon,mission,crew);run.tick=30;
    run.p.marineLastShot=-1;assert.equal(marineTorsoPose(run),base);
    run.p.marineLastShot=30;assert.equal(marineTorsoPose(run),base+"_fire");assert.equal(crewRecoil(run),1.1);
    run.tick=34;run.p.reload=30;assert.equal(marineTorsoPose(run),base+"_reload");assert.equal(crewRecoil(run),0);
    for(const suffix of ["","_fire","_reload"])assert.equal(marineTorsoImage({torso:images,crew:{}},base+suffix,crew),images[image]);
    const saved=serializeRun(run);assert.equal(restoreRun(saved).crewId,crew);
  }
});
test("new carried profiles preserve drawing state and show separate reload and fire geometry",()=>{
  for(const base of ["auriga_pistol","covenant_rifle"]){
    const calls=[];
    for(const suffix of ["","_fire","_reload"]){const c=context();drawCarriedWeaponDetails(c.g,base+suffix,"marine");c.balanced();calls.push(c.calls)}
    assert.notDeepEqual(calls[0],calls[1]);assert.notDeepEqual(calls[0],calls[2]);
  }
});
