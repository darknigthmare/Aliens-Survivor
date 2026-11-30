#!/usr/bin/env python3
"""v94: pin publisher-announced Isolation 2 source and prevent release/model inventions."""
from pathlib import Path
import hashlib
import importlib.util
import json
ROOT=Path(__file__).resolve().parents[1]
PIN="2b1b4838b88f69142e60b8e173efbe46948b370b"
SRC=ROOT/"data/franchise/references/isolation2-prealpha-official-audit-v94.json"
def git_blob(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def validate():
 raw=SRC.read_bytes()
 assert git_blob(raw)==PIN,"Alien_base canonical source SHA changed"
 d=json.loads(raw)
 assert d["version"]=="v0.94" and d["asOf"]=="2026-11-30"
 assert len(d["records"])==d["quality"]["records"]==38
 assert len(d["sourceIndex"])==d["quality"]["sourceLeads"]==9
 assert d["media"]["officialTitle"]=="Alien: Isolation 2"
 assert d["media"]["protagonist"]=="Blake" and d["media"]["mainLocation"]=="Kurosaki Station"
 assert d["media"]["releaseStatus"]=="UNRELEASED_DATE_TBD"
 assert d["quality"]["firstPartyOrPlatformSourcePages"]==7
 assert not d["quality"]["releaseDateConfirmed"]
 assert not d["quality"]["fullGamePlaythroughAvailable"]
 assert d["quality"]["newBiologicalCastes"]==0 and d["quality"]["approvedSprites"]==0
 assert len({x["id"] for x in d["records"]})==38
 for row in d["records"]:
  assert row["mediaStatus"]=="ANNOUNCED_NOT_RETAIL_RELEASED"
  assert row["canonicalScope"]=="ALIEN_ISOLATION_2_2026_PRE_ALPHA"
  assert row["sourceIds"] and all(id in d["sourceIndex"] for id in row["sourceIds"])
  assert not row["certifiedBiologicalNewCaste"] and not row["productionAssetCreated"]
  assert not row["gameplayInSurvivorImplemented"] and not row["rightsCleared"]
  assert row["approvedViews"]==row["verifiedSourceFrames"]==row["licensedArtPaths"]==[]
 assert all(d["controls"][k] for k in (
  "blakeNotAmandaPlayable","oneXenoAdaptiveDoesNotMeanNewCaste",
  "prealphaPromoScreenshotsNotShippedGameplay","prologueLoadoutRestrictionsNotFullGameRemovedFeatures"))
 old=json.loads((ROOT/"data/art-backlog.v1.json").read_bytes())
 assert old["count"]==len(old["tasks"])==125
 script=ROOT/"scripts/export_isolation2_research_v94.py"
 spec=importlib.util.spec_from_file_location("isolation2_export_v94",script)
 mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
 summary=mod.summary()
 assert summary["referenceSubjects"]==38 and summary["conditionalResearchTasks"]==304
 assert summary["uniqueTaskIds"]==304 and summary["conditionalQAStagesPerSubject"]==8
 assert summary["fullyValidatedGameFrames"]==summary["approvedSprites"]==summary["rightsCleared"]==0
 return {"ok":True,"version":"v0.94","name":"Alien: Isolation 2","release":"TBD",
  "subjects":38,"conditionalQA":304,"sourceUrls":9,"approvedSprites":0,"backlogOriginal":125}
if __name__=="__main__":print(json.dumps(validate(),ensure_ascii=False,indent=2))
