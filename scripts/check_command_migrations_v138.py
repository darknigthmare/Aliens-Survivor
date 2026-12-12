#!/usr/bin/env python3
"""Contrôle local avec Git et Node 22 ou 24. --frontier inclut les révisions jusqu’à la v1.39."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import tarfile

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "data/command-migrations.v138.json"
RELIEF_REPORT = ROOT / "data/relief-migrations.v139.json"
FRONTIER_REPORT = ROOT / "data/frontier-migrations.v140.json"
COMMAND_MODULES = "engine base career squad specialists defense pack horde civilians freight vehicles maintenance"
RELIEF_MODULES = COMMAND_MODULES + " relief recovery incident morale"
FRONTIER_MODULES = RELIEF_MODULES + " frontier grid driver stretcher"
REVISIONS = {
    "1.26": "63aa706b67f143312f61496408d68d0d442de857",
    "1.27": "12dfa7e5569ea317203f2df1878fcf21be80a707",
    "1.28": "6faec6e8eb32f733bc4874d5e7eb063c04720448",
    "1.29": "00085329ffc935516b08aaecaf73fdc7e8e6ec16",
    "1.30": "a4b5604fd68da1695769275c690c54d2d06efa6e",
    "1.31": "f9034ce1474bf300d9d4e30ecaadf8d3bfcb4c14",
    "1.32": "dee651456d638f76f4450bcdd52f33e1a2cc3f4c",
    "1.33": "a68508f79853b61d48d4388c1f9374c05062697a",
    "1.34": "e401780686282119e59e4a32c0c1ad5a8745510e",
    "1.35": "3a32abba32a624415cbbae9e1e6d43921d951456",
    "1.36": "2a77b95cf86260626afec51cee58cb474da76421",
    "1.37": "ce79e11d217f7d10571429ce57408cd163102479",
}

# Only the old engine's relative module graph is linked. No extracted files,
# package resolution, browser storage, arbitrary revision input or checkout.
PROBE = r"""
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createContext,SourceTextModule} from "node:vm";
import {createHash} from "node:crypto";
import {encodeWorld,decodeWorld,stepWorld} from "./prototype/world-engine.mjs";
import {hadley} from "./prototype/world-hadley.mjs";
import {hadleyHorde} from "./prototype/world-horde.mjs";
import {otherWorlds} from "./prototype/world-sites.mjs";
import {advanceCareer,canExtend,canContinue} from "./prototype/world-career.mjs";
const sources=JSON.parse(readFileSync(0,"utf8")),context=createContext({structuredClone}),modules=new Map();
function historical(name){
  if(!/^\.\/[\w-]+\.mjs$/.test(name)||!Object.hasOwn(sources,name))throw Error("Import hors révision "+name);
  if(!modules.has(name))modules.set(name,new SourceTextModule(sources[name],{identifier:name,context}));
  return modules.get(name);
}
const old={};
for(const name of ["engine","hadley","horde","sites","career",...(sources["./world-specialists.mjs"]?["specialists"]:[]),
  ...(sources["./world-relief.mjs"]?["morale","recovery"]:[])]){
  if(name==="career"&&!sources["./world-career.mjs"])continue;
  const mod=historical("./world-"+name+".mjs");
  if(mod.status==="unlinked")await mod.link(historical);
  await mod.evaluate();
  Object.assign(old,mod.namespace);
}
const current=[hadley,hadleyHorde,...otherWorlds],counts={},digest=createHash("sha256");
function check(site,s,kind){
  const tag=site.id+" / "+kind,world=current.find(w=>w.id===site.id);
  const raw=old.encodeWorld(s),before=JSON.parse(raw);
  assert.ok(old.decodeWorld(raw,site),tag+" · source invalide");
  const migrated=decodeWorld(raw,world);
  assert.ok(migrated,tag+" · migration refusée");
  assert.equal(migrated.commandVersion,138,tag);
  assert.equal(migrated.reliefVersion,139,tag);
  assert.equal(migrated.frontierVersion,140,tag);
  for(const key of ["morale","incident","recovery","grid","driver","stretcher"])
    assert.equal(!!migrated[key],world===hadley||world===hadleyHorde,tag+" · "+key);
  assert.ok(!Object.hasOwn(migrated,"frontier"),tag+" · suite activée sans choix");
  assert.equal(Object.hasOwn(migrated,"relief"),Object.hasOwn(before,"relief"),tag);
  for(const key of ["base","defense","pack","bonds","morale","incident","recovery","relief"])if(Object.hasOwn(before,key))
    assert.deepEqual(migrated[key],before[key],tag+" · "+key);
  if(kind==="campaignEnd"){
    assert.ok(canExtend(migrated));assert.equal(advanceCareer(world,migrated),null);
    assert.equal(advanceCareer(world,migrated,"frontier"),null);
    const extended=advanceCareer(world,migrated,true);
    assert.equal(extended.career.stage,3);
    const reopened=decodeWorld(encodeWorld(extended),world);
    assert.equal(reopened?.career.stage,3,tag);
    assert.deepEqual(reopened.relief,extended.relief,tag);
  }
  if(kind==="campaignReliefEnd"){
    assert.ok(canContinue(migrated));
    assert.equal(advanceCareer(world,migrated),null);
    assert.equal(advanceCareer(world,migrated,true),null);
    const extended=advanceCareer(world,migrated,"frontier");
    assert.equal(extended.career.stage,5);
    assert.equal(extended.frontier.transferred,before.relief.rescued+1);
    assert.equal(extended.frontier.condition,Math.ceil(before.relief.stability));
    assert.equal(extended.recovery.patient,"safe");
    const reopened=decodeWorld(encodeWorld(extended),world);
    assert.equal(reopened?.career.stage,5,tag);
    for(const key of ["career","frontier","grid","driver","stretcher","morale","recovery"])
      assert.deepEqual(reopened[key],extended[key],tag+" · nouveau départ · "+key);
    assert.equal(encodeWorld(migrated),encodeWorld(decodeWorld(raw,world)),tag+" · bilan modifié");
  }
  for(const key of ["worldId","zone","seat","time","hp","kills","result","tick"])
    assert.equal(migrated[key],s[key],tag+" · "+key);
  for(const key of ["checked","visited","squad","career","civilians","operations","accessVersion"])
    if(Object.hasOwn(before,key))assert.deepEqual(migrated[key],before[key],tag+" · "+key);
  // New reels and maintenance gauges can extend existing freight and vehicles.
  for(const [key,value] of Object.entries(before.freight??{}))assert.deepEqual(migrated.freight[key],value,tag);
  for(const [i,v] of before.vehicles.entries())
    for(const [key,value] of Object.entries(v))assert.deepEqual(migrated.vehicles[i][key],value,tag+" · "+key);
  for(const key of ["x","y","heading"])assert.equal(migrated.player[key],before.player[key],tag);
  if(s.horde)for(const key of ["elapsed","level","kills","xp","rng"])
    assert.equal(migrated.horde[key],s.horde[key],tag+" · "+key);
  assert.equal(!!migrated.base,!!s.career,tag);
  assert.equal(!!migrated.defense,world===hadley||world===hadleyHorde,tag);
  stepWorld(world,migrated,{},1/60);
  assert.equal(migrated.tick,s.tick+Number(s.result==="playing"),tag);
  const saved=encodeWorld(migrated);
  assert.ok(decodeWorld(saved,world),tag+" · seconde lecture refusée");
  digest.update(tag).update(raw).update(saved);
  counts[kind]=(counts[kind]??0)+1;
}
function advance(site,s,frames,input){
  for(let i=0;i<frames;i++)old.stepWorld(site,s,input,1/60);
}
// After the prepared third debrief, run shifts four and five using only the
// historical engine's controls. The current engine reads the checkpoints.
function reliefCampaign(w,final){
  let s=old.advanceCareer(w,final,true);
  function walk(x,y){
    for(let i=0;i<1500;i++){
      const dx=x-s.player.x,dy=y-s.player.y,d=Math.hypot(dx,dy);
      if(d<.05)return;
      const scale=1/Math.max(7/60,d);
      advance(w,s,1,{x:dx*scale,y:dy*scale,sprint:true});
    }
    assert.fail("Déplacement bloqué vers "+x+", "+y);
  }
  function use(x,y,id){
    walk(x,y);
    const a=old.nearbyAction(w,s);
    assert.equal(a?.id??a?.type,id);
    old.interact(w,s);
  }
  function board(kind){
    const v=s.vehicles.find(v=>v.kind===kind);
    walk(v.x,v.y);old.boardOrLeave(w,s);
    assert.equal(s.vehicles[s.seat],v);
  }
  function drive(x,forward){
    const v=s.vehicles[s.seat];
    for(let n=0;n<1500;n++){
      if((v.x-x)*forward>=0){advance(w,s,60,{brake:true});return;}
      advance(w,s,1,{forward});
    }
    assert.fail("Transport bloqué vers "+x);
  }
  assert.equal(s.career.stage,3);
  check(w,s,"campaignFourth");
  for(let i=0;i<3;i++)old.interact(w,s);
  old.mobilize(w,s);
  old.setStance(s,"support");old.recoveryAction(w,s,"mechanic","engineer");
  assert.equal(s.morale.stance,"support");assert.equal(s.recovery.stations.mechanic,"engineer");
  walk(1037,447);use(1037,477,"alert");
  walk(1037,482);use(1044,482,"valve");use(1053,482,"foam");
  walk(1053,472);use(1048,472,"cover");use(1054,472,"power");
  walk(1061,472);use(1061,477,"call");
  advance(w,s,180,{});assert.equal(s.incident.phase,"rising");
  check(w,s,"campaignLift");
  advance(w,s,180,{});use(1061,477,"open");
  walk(1050,477);assert.equal(s.incident.people.length,3);
  check(w,s,"campaignEscort");
  walk(1037,477);walk(1037,485);advance(w,s,240,{});
  use(1037,485,"shelter");assert.equal(s.incident.saved,3);
  walk(1037,447);use(w.extraction.x,w.extraction.y,"extract");
  assert.equal(s.result,"complete");
  check(w,s,"campaignFourthEnd");
  s=old.advanceCareer(w,s);
  assert.equal(s.career.stage,4);assert.equal(s.relief.rescued,3);
  check(w,s,"campaignFifth");
  board("loader");drive(1024.8,1);old.interact(w,s);
  assert.equal(s.recovery.patient,"carried");
  check(w,s,"campaignPatient");
  drive(1019.9,-1);old.interact(w,s);assert.equal(s.recovery.patient,"safe");
  old.boardOrLeave(w,s);board("apc");drive(1016,1);
  assert.ok(s.relief.elapsed>0);
  check(w,s,"campaignLoading");
  advance(w,s,180,{});assert.equal(s.relief.phase,"transit");
  check(w,s,"campaignTransit");
  drive(1103,.48);advance(w,s,60,{});assert.ok(s.relief.elapsed>0);
  check(w,s,"campaignTriage");
  advance(w,s,300,{});assert.equal(s.relief.phase,"delivered");
  old.boardOrLeave(w,s);
  use(w.extraction.x,w.extraction.y,"extract");assert.equal(s.result,"complete");
  check(w,s,"campaignReliefEnd");
}
for(const site of [old.hadley,old.hadleyHorde,...old.otherWorlds]){
  const s=old.beginWorld(site);
  check(site,s,"start");
  if(s.squad){
    for(let i=0;i<3;i++)old.interact(site,s);
    assert.equal(s.squad.members.filter(m=>m.recruited).length,3);
    check(site,s,"recruit");
  }
  advance(site,s,80,{x:.1});
  check(site,s,"walk");
  if(!s.vehicles.length)continue;
  old.boardOrLeave(site,s);
  assert.ok(s.seat>=0,site.id);
  check(site,s,"board");
  const v=s.vehicles[s.seat],x=v.x,y=v.y;
  if(v.kind==="dropship")old.flight(site,s);
  advance(site,s,20,{forward:1});
  assert.ok(Math.hypot(v.x-x,v.y-y)>0,site.id);
  check(site,s,"drive");
}
if(old.startCareer){
  const w=old.hadley,s=old.startCareer(w);
  check(w,s,"campaignStart");
  for(let i=0;i<3;i++)old.interact(w,s);
  advance(w,s,300,{x:1});
  check(w,s,"campaignWalk");
  // Prepared end-of-shift fixture, including one loss and surviving late arrivals.
  Object.assign(s.civilians[0],{x:1021,y:434,state:"evacuated",heading:0});
  Object.assign(s.player,{x:w.extraction.x,y:w.extraction.y});
  Object.assign(s.squad.members[0],{hp:0,moving:false,via:null});
  old.interact(w,s);
  assert.equal(s.result,"complete");
  check(w,s,"campaignDebrief");
  const next=old.advanceCareer(w,s);
  assert.ok(next.career.roster.marine.lost&&next.career.stage===1);
  check(w,next,"campaignNext");
  if(old.mobilize){
    const final=old.startCareer(w);
    for(let i=0;i<3;i++)old.interact(w,final);
    old.mobilize(w,final);
    assert.equal(final.squad.members.length,6);
    check(w,final,"sixRecruits");
    // Prepare the third debrief in the historical engine, then verify both
    // choices after migration. No v1.39 fields are written by this fixture.
    final.base.rooms.hangar=2;final.base.stock=5;
    Object.assign(final.civilians[0],{x:1021,y:434,state:"evacuated",heading:0});
    Object.assign(final.career,{stage:2,sorties:2,safe:1,history:[0,1].map(stage=>
      ({stage,won:true,home:6,lost:0,rescued:1-stage}))});
    final.checked=[0];final.operations={phase:"complete",elapsed:w.operations.duration};
    Object.assign(final.player,{x:w.extraction.x,y:w.extraction.y});
    old.interact(w,final);assert.equal(final.result,"complete");
    check(w,final,"campaignEnd");
    if(sources["./world-relief.mjs"])reliefCampaign(w,final);
  }
}
console.log(JSON.stringify({counts,roundTripsSha256:digest.digest("hex"),node:process.version}));
"""


def check(version, commit):
    archive = subprocess.run(
        ["git", "--no-replace-objects", "archive", "--format=tar", commit, "--", "prototype/*.mjs"],
        cwd=ROOT, capture_output=True, timeout=30, env={**os.environ, "GIT_NO_LAZY_FETCH": "1"})
    if archive.returncode:
        raise SystemExit(f"Historique Git indisponible pour v{version} ({commit}). "
                         "Ce contrôle nécessite l’historique local. Vérifiez la profondeur du clone.\n"
                         + archive.stderr.decode(errors="replace"))
    with tarfile.open(fileobj=io.BytesIO(archive.stdout)) as files:
        sources = {"./" + Path(f.name).name: files.extractfile(f).read().decode()
                   for f in files if f.isfile() and Path(f.name).parent == Path("prototype")}
    run = subprocess.run(
        ["node", "--experimental-vm-modules", "--input-type=module", "-e", PROBE],
        cwd=ROOT, input=json.dumps(sources), capture_output=True, text=True, timeout=30)
    if run.returncode:
        raise SystemExit(f"Échec de reprise depuis v{version} ({commit})\n{run.stderr}")
    result = json.loads(run.stdout)
    total = sum(result["counts"].values())
    if total != {"1.36": 30, "1.37": 34, "1.38": 36, "1.39": 46}.get(version, 26):
        raise SystemExit(f"Couverture incomplète pour v{version} ({total} cas)")
    if version == "1.39":
        result["hashes"] = {f"world-{n}.mjs": hashlib.sha256(sources[f"./world-{n}.mjs"].encode()).hexdigest()
                            for n in RELIEF_MODULES.split()}
    return {"source": version, "commit": commit, "passed": total, **result}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Actualiser le rapport de la version sélectionnée")
    parser.add_argument("--relief", action="store_true", help="Inclure la campagne de la v1.38 et le choix de la relève")
    parser.add_argument("--frontier", action="store_true", help="Inclure --relief, la v1.39 et le passage à la sixième sortie")
    args = parser.parse_args()
    revisions = dict(REVISIONS)
    version, dest, names = "1.38", REPORT, COMMAND_MODULES
    if args.relief or args.frontier:
        revisions["1.38"] = "48412e2513f0db9aed87a880065e17b8b36a1e53"
        version, dest, names = "1.39", RELIEF_REPORT, RELIEF_MODULES
    if args.frontier:
        revisions["1.39"] = "5a053e38c2a50ad018f960779dfb67e54c5b7262"
        version, dest, names = "1.40", FRONTIER_REPORT, FRONTIER_MODULES
    runs = [check(v, sha) for v, sha in revisions.items()]
    hashes = {p.name: hashlib.sha256(p.read_bytes()).hexdigest()
              for p in (ROOT / f"prototype/world-{n}.mjs" for n in names.split())}
    node = runs[0]["node"]
    for row in runs:
        del row["node"]
    fixtures = "Les bilans des trois premières sorties" if args.frontier else "Les bilans de campagne"
    report = {
        "version": version, "node": node,
        "method": "Modules Git épinglés et chargés en mémoire. Chaque version écrit et relit son état. "
                  f"La v{version} vérifie la migration, simule un pas de 1/60 s si la partie est active, puis sauvegarde et relit.",
        "limits": "Neuf expéditions. Plusieurs révisions peuvent produire des sauvegardes identiques. "
                  f"{fixtures} sont préparés dans leur moteur d’origine. "
                  "Sans navigateur ni partie humaine. Contrôle local hors CI nécessitant l’historique Git.",
        "hashes": hashes, "passed": sum(r["passed"] for r in runs), "runs": runs,
    }
    if args.frontier:
        report["method"] += (" Depuis le bilan 3 préparé dans la v1.39, les commandes de cette version jouent les "
                             "sorties 4 et 5. Après migration, les bilans 3 et 5 proposent chacun une suite facultative. "
                             "Les départs 4 et 6 sont sauvegardés et relus.")
    if args.write:
        dest.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"PASS v{version} · {report['passed']} reprises sur {len(runs)} révisions Git")


if __name__ == "__main__":
    main()
