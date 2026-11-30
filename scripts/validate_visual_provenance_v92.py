#!/usr/bin/env python3
"""v92 - preserve source provenance; 194 quarantined names/photos != proven wrong images."""
from collections import Counter
import hashlib
import importlib.util
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PINS={
 "data/franchise/references/all-media-asset-evidence-v91.json":"e444e1910d42b14cd5a7429cde3a0d0db6d2c22b",
 "data/franchise/references/all-media-image-identity-escalations-v92.json":"2dd822d2d4bc834a12ad16767b925b5e04c60031"
}
def read(p):return json.loads((ROOT/p).read_bytes())
def sha(data):return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
def validate():
 for file,expected in PINS.items():
  assert sha((ROOT/file).read_bytes())==expected,("central source SHA mismatch",file)
 source=read("data/franchise/references/all-media-asset-evidence-v91.json")
 data=read("data/franchise/references/all-media-image-identity-escalations-v92.json")
 assert data["version"]=="v0.92" and source["version"]=="v0.91"
 assert data["sourceManifestBlob"]==PINS["data/franchise/references/all-media-asset-evidence-v91.json"]
 assert len(source["workorders"])==1200
 checks=data["checks"]
 assert len(checks)==data["quality"]["escalations"]==194
 ids={};flags=Counter()
 for original in source["workorders"]:ids[original["workorderId"]]=original
 assert len(ids)==1200 and len({x["sourceWorkorderId"] for x in checks})==194
 for row in checks:
  src=ids[row["sourceWorkorderId"]]
  assert row["name"]==src["name"] and row["work"]==src["work"] and row["kind"]==src["kind"]
  expected=[]
  if src["sourceUrlCount"]==0:expected.append("NO_DIRECT_MEDIA_SOURCE_URL")
  if src["centralSameNameCount"]>0:expected.append("NAME_COLLIDES_WITH_CENTRAL_ENTITY")
  if src["observedThumbnailLeads"]>0:expected.append("THUMBNAIL_NOT_VERIFIED_MULTI_VIEW")
  assert expected and row["flags"]==expected
  flags.update(row["flags"])
  assert row["evidenceStatus"]=="QUARANTINED_PENDING_DIRECT_REVIEW"
  assert not row["sourceProofVerified"] and not row["trustedForLicensedOneToOneSprite"]
  assert not row["rightsCleared"] and not row["gameplayImplemented"]
  assert row["sourceFrameIds"]==row["approvedViews"]==row["approvedSpriteFiles"]==[]
 assert flags["NO_DIRECT_MEDIA_SOURCE_URL"]==20
 assert flags["NAME_COLLIDES_WITH_CENTRAL_ENTITY"]==166
 assert flags["THUMBNAIL_NOT_VERIFIED_MULTI_VIEW"]==11
 assert len({x["mediaFamily"] for x in checks})==10
 assert len(data["ambiguousCrossMediaBoundaries"])==8
 assert all(not x["verifiedSameAnatomy"] and not x["newBiologicalCasteClaim"]
    for x in data["ambiguousCrossMediaBoundaries"])
 assert data["quality"]["approvedImageViews"]==data["quality"]["legalClearances"]==data["quality"]["certifiedNewCastes"]==0
 proc=ROOT/"scripts/export_visual_provenance_v92.py"
 spec=importlib.util.spec_from_file_location("visual_qa_exporter",proc)
 mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
 assert len(list(mod.rows()))==194
 assert mod.summary()["quarantinedQA"]==194 and mod.summary()["completedPngFiles"]==0
 old=read("data/art-backlog.v1.json")
 assert old["count"]==len(old["tasks"])==125
 return {"ok":True,"version":"v0.92","sourceWorkorders":1200,"quarantined":194,
 "noDirectSource":20,"nameCollisions":166,"thumbnailOnly":11,"legacyArtEntities":125,"licensedSprites":0}
if __name__=="__main__":print(json.dumps(validate(),ensure_ascii=False,indent=2))
