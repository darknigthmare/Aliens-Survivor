#!/usr/bin/env python3
"""Verify canonical Alien_base v93 cut/concept artist/production source leads.
Source PAGE URL is not the same as a fully attributed PNG or a final 1:1 turnaround.
"""
from pathlib import Path
import hashlib
import json

ROOT=Path(__file__).resolve().parents[1]
PINS={
 "data/franchise/references/cut-concepts-source-locator-v93.json":"be0efcb3d528bdcd9ee4d47ad1b5c11b82524eb4",
 "data/franchise/references/all-media-image-identity-escalations-v92.json":"2dd822d2d4bc834a12ad16767b925b5e04c60031",
 "data/franchise/references/all-media-asset-evidence-v91.json":"e444e1910d42b14cd5a7429cde3a0d0db6d2c22b"
}
def read(p):return json.loads((ROOT/p).read_bytes())
def git_blob(data):return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()

def validate():
 for file,expected in PINS.items():
  assert git_blob((ROOT/file).read_bytes())==expected,("central Git blob SHA drift",file)
 d=read("data/franchise/references/cut-concepts-source-locator-v93.json")
 q=read("data/franchise/references/all-media-image-identity-escalations-v92.json")
 e=read("data/franchise/references/all-media-asset-evidence-v91.json")
 assert d["version"]=="v0.93" and d["asOf"]=="2026-11-30"
 assert d["sourceQuarantineBlob"]==PINS["data/franchise/references/all-media-image-identity-escalations-v92.json"]
 assert d["sourceAssetEvidenceBlob"]==PINS["data/franchise/references/all-media-asset-evidence-v91.json"]
 before=[x for x in q["checks"] if "NO_DIRECT_MEDIA_SOURCE_URL" in x["flags"]]
 assert len(before)==20 and len(d["items"])==20
 assert len({x["originEvidenceWorkorderId"] for x in d["items"]})==20
 source={x["workorderId"]:x for x in e["workorders"]}
 quarantined={x["sourceWorkorderId"]:x for x in before}
 for x in d["items"]:
  src=source[x["originEvidenceWorkorderId"]]
  old=quarantined[x["originEvidenceWorkorderId"]]
  assert old["id"]==x["quarantineId"] and src["sourceUrlCount"]==0
  assert src["name"]==x["name"] and src["work"]==x["media"]
  assert x["sourcePageFound"] and x["candidateSourceURLs"]
  assert all(url.startswith("https://") for url in x["candidateSourceURLs"])
  assert not x["photoOrFramePersonallyInspected"] and not x["exactArtworkDownloaded"]
  assert not x["licenseForReuse"] and not x["directAssetImageURLPinned"]
  assert not x["spriteApproval"]
  assert x["verifiedSourceFrameIds"]==x["approvedModelViews"]==[]
  assert x["artifactDeliveryStatus"]=="SOURCE_LINKS_ONLY_PENDING_DIRECT_VISUAL_CONFIRMATION"
  if not x["sourceSubjectConclusive"]:
   assert x["sourceMatchTier"] in {"WORK_LEVEL_CONTEXT_ONLY","PLANNED_PORT_CONTEXT_ONLY"}
 assert d["quality"]["candidateRows"]==20
 assert d["quality"]["subjectSpecificOrDeveloperRows"]==18
 assert d["quality"]["workContextOnlyRows"]==2
 assert d["quality"]["approvedSprites"]==d["quality"]["visualFramesReviewed"]==0
 assert all(d["controls"][k] for k in (
  "PS1PrototypeSeparateFromReleasedWindows","SaturnBuildNoVerifiedScreens",
  "PrisonModuleClaimUnsupportedByMatchedSource","RomulusConceptNotScreenUsed",
  "CovenantProtomorphNoExtraCasteByRenaming"))
 assert len(read("data/art-backlog.v1.json")["tasks"])==125
 return {"ok":True,"version":"v0.93","documentedConceptSourcePages":20,
         "sourceSpecificOrDeveloper":18,"contextOnly":2,
         "approvedSprites":0,"licensedArtCopied":0}
if __name__=="__main__":print(json.dumps(validate(),ensure_ascii=False,indent=2))
