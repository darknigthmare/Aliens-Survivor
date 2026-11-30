#!/usr/bin/env python3
"""v83: original KESTREL morphology + 37 media-atomic weapons crosswalk and workorders."""
import hashlib, json, subprocess, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PINS={
 "data/franchise/references/kestrel-morphology-completion-v83.json":"ab0bd5a81c486ccdc75366396e4789be437965ce",
 "data/franchise/references/gameplay-weapon-atomic-audit-v83.json":"e2ee2fd5394ed33e10d446e8d33306acd2118aeb"
}
def read(p):return json.loads((ROOT/p).read_bytes())
def blob(raw):return hashlib.sha1(b"blob "+str(len(raw)).encode("ascii")+b"\0"+raw).hexdigest()
def validate():
 for p,expected in PINS.items():
  assert blob((ROOT/p).read_bytes())==expected,("Alien_base canonical blob mismatch",p)
 original=read("data/franchise/references/kestrel-morphology-completion-v83.json")
 v80=read("data/franchise/references/original-caste-deep-dive-v80.json")
 roster=read("data/original-expansion.json")["enemies"]
 assert len(roster)==20 and len(v80["kestrelCandidateMorphologies"])==6
 existing={x["parentGameEnemyId"] for x in v80["kestrelCandidateMorphologies"]}
 extra={x["parentGameEnemyId"] for x in original["complementaryOriginalMorphologies"]}
 assert len(extra)==14 and not extra&existing
 assert extra|existing=={x["id"] for x in roster}
 assert len(original["complementaryOriginalMorphologies"])==14
 backlog=read("data/art-backlog.v1.json")
 assert backlog["count"]==len(backlog["tasks"])==125
 assert len([x for x in backlog["tasks"] if x.get("casteCandidateV80")])==6
 assert len([x for x in backlog["tasks"] if x.get("casteCandidateV83")])==14
 for item in original["complementaryOriginalMorphologies"]:
  p=next(x for x in backlog["tasks"] if x["entityId"]==item["parentGameEnemyId"])
  d=p["casteCandidateV83"]
  assert d["designId"]==item["id"] and set(item["detachedArtParts"])<=set(p["partSeparation"])
  assert p["directionCountTarget"]==8 and p["productionStatus"]=="MISSING"
  assert not d["gameplayIntegrated"] and not item["production"]["spriteProduced"]
 assert original["quality"]["confirmedNewBiologicalCastes"]==0
 v83=read("data/franchise/references/gameplay-weapon-atomic-audit-v83.json")
 rows=v83["records"]
 assert len(rows)==37 and len(v83["sources"])==15
 assert len({r["id"] for r in rows})==37
 from collections import Counter
 assert Counter(r["group"] for r in rows)=={
  "ACM13_MP":19,"ISO14_CRAFT":7,"PRIMAL02":6,"AFE2_PATCH4_20261124":5}
 for r in rows:
  assert len(r["parts"])>=5 and len(r["sourceIds"])>=3
  assert set(r["sourceIds"])<=set(v83["sources"])
  assert not r["spriteAssetPaths"] and not r["sourceCaptureFramesApproved"]
  assert not r["gameplayIntegrated"] and not r["rightsCleared"]
 assert v83["quality"]["directFramesReviewed"]==v83["quality"]["spritesProduced"]==0
 proc=subprocess.run([sys.executable,str(ROOT/"scripts/build_production_workorders.py")],
                    capture_output=True,text=True,check=True)
 work=json.loads(proc.stdout)
 v82rows=[r for r in work["workorders"] if r["origin"]=="media_v82_research_only_not_playable"]
 v81rows=[r for r in work["workorders"] if r["origin"]=="media_reference_only_not_playable_roster"]
 v83rows=[r for r in work["workorders"] if r["origin"]=="media_v83_atomic_reference_not_roster"]
 assert len(v81rows)==144 and len(v82rows)==216 and len(v83rows)==296
 assert work["artEntityCount"]==125 and work["mediaV83AtomicResearchCount"]==37
 assert len({r["taskId"] for r in v83rows})==296
 assert len({r["entityId"] for r in v83rows})==37
 assert all(r["status"]=="MISSING" and not r["productionAllowed"] and not r["completionEvidence"] for r in v83rows)
 return {"ok":True,"v":"v0.83","originalRoleMorphs":20,"newOriginalBriefs":14,
         "atomicCombatDossiers":37,"atomicWorkorders":296,"v81Legacy":144,"v82Legacy":216,"approvedSprites":0}
if __name__=="__main__":print(json.dumps(validate(),ensure_ascii=False,indent=2))
