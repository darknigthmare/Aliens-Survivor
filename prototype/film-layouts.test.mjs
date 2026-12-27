import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {validAimLock} from "./tactical-targeting.mjs";
import {create,step,choose,snapshot,sceneOf,layout,center,fits,floor,toggleDoor,doorCenter,canExtract,TICK,COLS} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {FILM_LAYOUTS,filmLayoutGrid} from "./film-layouts.mjs";
import {sectorPlanFor,planOfSector,FILM_SECTOR_MISSIONS} from "./film-sectors.mjs";
import {starterWeapon,SURVIVAL_ELITE_TIMES} from "./survival.mjs";
import {filmSectorDef,drawFilmFixtures,drawFilmSector} from "./film-sector-art.mjs";
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
const index=p=>Math.floor(p.y/32)*COLS+Math.floor(p.x/32);
const make=(id,revision)=>create(1000,starterWeapon(id),id,undefined,revision?{sectorRevision:revision}:{});
const finishContact=s=>{for(let n=0;n<75&&s.civilianContact;n++)step(s);assert.equal(s.civilianContact,null)};

// Captured from HEAD 12dfa7e before distinct-film architecture was introduced.
const legacyHashes=[
  ["f79","a68a52825bbac62abb64c1e5b35bc8d20ed85ddd80999692caa7f6cbfe75822a","a22dc11d01500c13f62efc34baa00902d33d29c6fe013254c36acc85ddb4f8f4"],
  ["f92","838085f3de7077158c7b7094bcbebf1cadb190b6a3f7e8ed61b9af1eac6a5310","5d4e83d9238d553a72f26625425c322ccb540fbd3e6b8c6d492eadeaa47d96d7"],
  ["f97","a445d5682b703e559e0b805493442ac782e0a7067e79b20631b37df444a9e090","ba94f6061449dd528ff6e0a358b2603bd8b421498da54a9170ed9111e15f770c"],
  ["p12","f9e49cb49f6c6e180b6f2f735db1dd352f14847f2456b267b2e1946f9d43eeea","8f653c759f72f122878700903d4606b4bde1411d6d5609275a989cb44fa1bbed"],
  ["c17","e097991fc74ddbba371f7f72f34913c7f32ab63e81f60b0ab5357145860a2b3c","baba571451ec24c78f53a14e1974f752c95f258786b7ad6b901ad9c9ba1a8218"],
  ["f24","c656030e5578f6c482735ecfa41598e2ca92364cc8bc6a5ded81293377998360","3e443f80e95ca434c1ee418027d2e1490464354698bd29dc291448609e09e51e"]
];

test("six revision-3 film arenas have different architecture and correctly placed interactions/fixtures",()=>{
  const hashes=new Set(),hadley=hash(layout());
  for(const id of FILM_SECTOR_MISSIONS){
    const s=make(id),site=FILM_LAYOUTS[id],plan=sectorPlanFor(id),nav=s.navLarge;
    assert.equal(s.sector.revision,3);assert.equal(site.classification,"ori");
    assert.equal(sceneOf(s),site);assert.equal(planOfSector(id,s.sector),plan);
    assert.deepEqual({x:s.p.x,y:s.p.y},site.start);assert.deepEqual(s.exit,site.exit);
    assert.deepEqual({x:s.terminal.x,y:s.terminal.y},site.terminal);
    assert.notEqual(hash(filmLayoutGrid(site)),hadley);hashes.add(hash(filmLayoutGrid(site)));
    for(const p of [site.start,site.exit,site.terminal,...site.caches,...site.vents,...site.tunnels,...site.scaffolds,site.hatch])
      assert.ok(nav[index(p)]>=0&&fits(s.grid,p.x,p.y,17),id+" fixture "+JSON.stringify(p));
    for(const p of site.rails.flatMap(t=>[t.from,t.to]))assert.ok(floor(s.grid,p.x,p.y),id+" rail footprint");
    for(const z of site.freight)for(let y=z.y;y<z.y+z.h;y++)for(let x=z.x;x<z.x+z.w;x++)assert.equal(s.grid[y*COLS+x],0,id+" freight");
    for(const z of [...site.flood,...site.heat,...site.coolant])for(let y=z.y;y<z.y+z.h;y++)for(let x=z.x;x<z.x+z.w;x++)assert.equal(filmLayoutGrid(site)[y*COLS+x],1,id+" material on floor before movable barricades");
    // Each fixed room retains a real horde socket; core filters occupied/colliding alternatives.
    for(const [x,y,w,h] of site.rooms){const sockets=[center(x+2,y+2),center(x+w-3,y+h-3),center(x+w-3,y+2)];assert.ok(sockets.some(p=>nav[index(p)]>=0),id+" room spawn");}
  }
  assert.equal(hashes.size,6);
  assert.equal(create(1000,"weapon_m41a","mission_survival").sector.revision,2,"Hadley retains revision 2");
});

test("film bulkheads close their own footprint and can reopen from either side after save/restore",()=>{
  for(const id of FILM_SECTOR_MISSIONS){
    for(const def of FILM_LAYOUTS[id].doors){
      const s=make(id);s.nextSpawn=10**9;const c=doorCenter(def),dx=def.w===1?32:0,dy=def.h===1?32:0;
      Object.assign(s.p,{x:c.x-dx,y:c.y-dy});
      assert.ok(fits(s.grid,s.p.x,s.p.y,s.p.r),id+" door approach");
      assert.equal(toggleDoor(s,def.id),true,id+" closes");finishContact(s);
      for(let y=def.y;y<def.y+def.h;y++)for(let x=def.x;x<def.x+def.w;x++)assert.equal(s.grid[y*COLS+x],0);
      const back=restoreRun(serializeRun(s));assert.equal(back.doors[def.id],false);assert.deepEqual(back.grid,s.grid);
      Object.assign(back.p,{x:c.x+dx,y:c.y+dy});
      assert.ok(fits(back.grid,back.p.x,back.p.y,back.p.r));
      assert.equal(toggleDoor(back,def.id),true,id+" opens from far side");finishContact(back);
      assert.deepEqual(back.grid,make(id).grid);
    }
  }
});

test("revision-2 film grids and legacy simulation retain their golden bytes apart from additive state fields",()=>{
  for(const [film,gridHash,runHash] of legacyHashes){
    const id="mission_survival_"+film,s=make(id,2);
    assert.equal(hash(s.grid),gridHash,id+" grid");
    for(let n=0;n<600;n++){if(s.state==="upgrade")choose(s,s.offers[0]);step(s);}
    // Colonial, no closed door and no withdrawal: the historical simulation still
    // matches after removing the documented additive v1.30–v1.32 schema fields.
    const legacySnapshot=JSON.parse(snapshot(s));
    assert.equal(legacySnapshot.difficulty,"colonial");
    assert.equal(legacySnapshot.extractionHold,-1);
    assert.ok(Object.values(legacySnapshot.doorPressure).every(v=>v===0));
    assert.deepEqual(legacySnapshot.chestRewards,{credits:0,damage:0,score:0,bosses:0});
    assert.equal(legacySnapshot.pendingChest,null);
    assert.equal(legacySnapshot.acidShieldUntil,0);
    assert.equal(s.accessVersion,133,"deployment provenance is saved metadata");
    assert.equal(JSON.parse(serializeRun(s)).run.accessVersion,133);
    assert.equal(Object.hasOwn(legacySnapshot,"accessVersion"),false,"provenance is excluded from the simulation snapshot");
    assert.equal(legacySnapshot.passiveState.secondWindUsed,false);
    assert.ok(Number.isInteger(legacySnapshot.passiveState.lastDamageAt)&&legacySnapshot.passiveState.lastDamageAt>=-1&&legacySnapshot.passiveState.lastDamageAt<=s.tick);
    delete legacySnapshot.difficulty;
    delete legacySnapshot.extractionHold;
    delete legacySnapshot.doorPressure;
    delete legacySnapshot.chestRewards;
    delete legacySnapshot.pendingChest;
    delete legacySnapshot.passiveState;
    // v1.32 records a per-weapon lock. Prove its schema before removing only
    // that additive history: no enemy, damage, projectile or RNG field is masked.
    for(const slot of [legacySnapshot.p,...legacySnapshot.supportWeapons]){
      if(slot.aimLock!==undefined){assert.ok(validAimLock(slot.aimLock,s.tick,s.nextId));delete slot.aimLock;}
    }
    delete legacySnapshot.acidShieldUntil;
    // These old ten-second film fixtures have no noisy objectives, burned eggs
    // or defended sas. Preserve their combat bytes; remove only proved additive observations.
    assert.equal(legacySnapshot.alertState,null);delete legacySnapshot.alertState;
    assert.deepEqual(legacySnapshot.sasDefense,{doorId:null,ticks:0,bestTicks:0});delete legacySnapshot.sasDefense;
    assert.equal(legacySnapshot.stats.burnedEggs,0);delete legacySnapshot.stats.burnedEggs;
    const equipped=new Set([s.weaponId,...s.supportWeapons.map(w=>w.weaponId)]);
    for(const item of [...legacySnapshot.bullets,...legacySnapshot.zones])if(item.sourceWeapon!==undefined){
      assert.ok(equipped.has(item.sourceWeapon));delete item.sourceWeapon;
    }
    assert.equal(hash(JSON.stringify(legacySnapshot)),runHash,id+" simulation");
    const back=restoreRun(serializeRun(s));assert.equal(back.sector.revision,2);assert.equal(hash(back.grid),gridHash);
    assert.equal(snapshot(back),snapshot(s));
  }
});

test("each distinct film arena activates its own relay, schedules the film boss and extracts at its own exit",()=>{
  for(const id of FILM_SECTOR_MISSIONS){
    const s=make(id);s.nextSpawn=10**9;s.p.reload=10**6;
    Object.assign(s.p,s.terminal);step(s,{interact:true});finishContact(s);assert.equal(s.terminal.activated,true);assert.equal(s.events.filter(e=>e.text==="Relais activé.").length,1);
    s.tick=1440*TICK-1;s.eliteMilestones=[...SURVIVAL_ELITE_TIMES];step(s);
    const boss=s.enemies.find(e=>e.finalElite);assert.ok(boss,id+" boss spawned at 24:00");
    assert.ok(s.navLarge[index(boss)]>=0&&fits(s.grid,boss.x,boss.y,17));
    const saved=restoreRun(serializeRun(s));assert.equal(saved.sector.revision,3);assert.deepEqual(saved.grid,s.grid);
    boss.hp=1; // One real hit records boss defeat instead of forging the result flag.
    s.bullets.push({x:boss.x,y:boss.y,vx:0,vy:0,damage:10000,life:2});step(s);
    assert.ok(s.bossDefeated,id+" boss defeat");
    s.tick=1500*TICK;s.enemies=[];s.acid=[];s.p.invuln=600;Object.assign(s.p,s.exit);
    assert.ok(canExtract(s));step(s,{interact:true});assert.equal(s.state,"run",id);assert.equal(s.extractionHold,0);s.extractionHold=1799;step(s);assert.equal(s.state,"won",id);
    assert.equal(restoreRun(serializeRun(s)).state,"won");
  }
});

test("film dressing uses revisioned fixture footprints and room labels without Hadley coordinates",()=>{
  const calls=[],ctx=new Proxy({canvas:{width:2048,height:1408},fillRect:(...a)=>calls.push(["fill",...a]),drawImage:(...a)=>calls.push(["image",...a]),fillText:(...a)=>calls.push(["text",...a])},{get:(target,key)=>target[key]??(()=>{}),set:(target,key,v)=>(target[key]=v,true)});
  const image={complete:true,naturalWidth:16},sprites={freight_stack:image,vent_grille:image},structures={tunnel:image,scaffold:image,hatch:image};
  for(const id of FILM_SECTOR_MISSIONS){
    calls.length=0;const s=make(id),def=filmSectorDef(id,s.sector);assert.equal(def.site,sceneOf(s));
    drawFilmFixtures(ctx,def.site,sprites,structures);drawFilmSector(ctx,def,s.sector,0);
    for(const z of def.site.freight)assert.ok(calls.some(c=>c[0]==="image"&&c[2]===z.x*32&&c[3]===z.y*32&&c[4]===z.w*32&&c[5]===z.h*32));
    assert.ok(calls.some(c=>c[0]==="text"&&c[1].includes("AGENCEMENT ORIGINAL")));
  }
});
