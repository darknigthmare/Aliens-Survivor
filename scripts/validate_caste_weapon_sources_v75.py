"""Validate targeted 2026 caste/weapon source dossiers; never certify images."""
from pathlib import Path
from collections import Counter
import json
root=Path(__file__).resolve().parents[1]
fr=root/"data/franchise/references"
d=json.loads((fr/"caste-weapon-actionability-v75.json").read_text(encoding="utf-8"))
bio=json.loads((fr/"bioforms.json").read_text(encoding="utf-8"))
ars=json.loads((fr/"arsenal-master.json").read_text(encoding="utf-8"))
res=json.loads((fr/"weapon-research.json").read_text(encoding="utf-8"))
weapons=json.loads((root/"data/weapons.json").read_text(encoding="utf-8"))
assert d["schema_version"]==1 and d["version"]=="v0.75"
assert d["asOf"]=="2026-11-30"
assert len(bio["records"])==26 and len(ars["records"])==200
assert len(res["records"])==129 and len(weapons["weapons"])==12
assert all(r["sourceEnrichmentVersion"]=="v0.75" for r in bio["records"])
assert all(len(r["refs"])>=2 and r["viewStatus"]=="unverified" and r["productionAllowed"] is False for r in bio["records"])
assert all(not r.get("visualApprovalV75",True) for r in ars["records"])
assert all(not r.get("visualApprovalV75",True) for r in res["records"] if r.get("sourceEnrichmentVersion")=="v0.75")
assert len([r for r in ars["records"] if r.get("sourceEnrichmentVersion")=="v0.75"])==32
assert len([r for r in res["records"] if r.get("sourceEnrichmentVersion")=="v0.75"])==11
prototype=weapons["weapons"]
assert len([r for r in prototype if r.get("refs")])==9
assert {r["id"] for r in prototype if not r.get("refs")}=={
    "weapon_pistol","weapon_em_pulse","weapon_acid_neutralizer"}
assert all(not r.get("productionReady",True) and r["visual_reference_status"]=="unverified"
           and r.get("evidenceStatusV75") for r in prototype)
for r in prototype:
    for ref in r.get("refs",[]):
        assert ref["url"].startswith("https://") and ref["views"]==[]
        assert ref["rights"]=="not_cleared" and ref["productionAllowed"] is False
conflict={r["id"] for r in ars["records"] if r.get("identityConflictV75")}
assert conflict=={
"weapon-016-heavy-pulse-rifle","weapon-020-es-4-electroshock-pistol",
"weapon-023-compound-bow","weapon-025-plasma-rifle"}
s=d["sources"]
assert len(s)==d["review"]["sourcePages"]>=36
assert len({v["url"] for v in s.values()})==len(s)
assert all(v["url"].startswith("https://") and v["rights"]=="not_cleared" and
           v["assetPixelCompared"] is False and v["viewsApproved"]==[] for v in s.values())
ids=set()
allowed=set(r["id"] for r in bio["records"])
arsid={r["id"] for r in ars["records"]}
for r in d["assetDossiers"]:
 assert r["id"] not in ids,r["id"]
 ids.add(r["id"])
 assert r["sourceIds"] and all(i in s for i in r["sourceIds"])
 assert len(set(r["sourceIds"]))==len(r["sourceIds"])
 assert r["evidenceStatus"] in ("named_or_primary_page_located_visual_asset_not_approved","quarantined_or_version_specific_documentary_source_only")
 assert not r["anglesVisuallyInspected"] and not r["productionReady"] and not r["copyPermitted"]
 assert r["rights"]=="not_cleared" and r["requiredViews"] and r["atomicProductionParts"]
 if r["targetType"]=="bioforms":assert r["targetId"] in allowed
 if r["targetType"]=="arsenal-master":assert r["targetId"] in arsid
assert len(ids)==d["review"]["dossiers"]>=55
assert sum(r["sourceClassification"]=="creature" for r in d["assetDossiers"])==d["review"]["creatureOrBioform"]
assert sum(r["sourceClassification"]=="weapon" for r in d["assetDossiers"])==d["review"]["weapon"]
assert sum(r["targetType"]=="bioforms" for r in d["assetDossiers"])==d["review"]["bioformSourceTargets"]
assert sum(r["sourceClassification"]=="creature" and r["work"]=="DARK23" for r in d["assetDossiers"])>=12
assert all(d["review"][k]==0 for k in ("approvedAngles","spritesApproved","clearanceConfirmed","originalVideoTurntablesActuallyWatched"))
assert len(d["variantPolicies"])>=7
assert any("ES-4" in r["name"] and r["sourceIds"]==["ES4_UNVERIFIED"] for r in d["assetDossiers"])
assert any("Compound Bow" in r["name"] and r["sourceIds"]==["BOW_LOCAL"] for r in d["assetDossiers"])
assert any("UA 571-C" in r["name"] and "FILM_SENTRY" in r["sourceIds"] for r in d["assetDossiers"])
print(json.dumps({"bioformsEnriched":len(bio["records"]),"arsenalEnriched":32,"researchEnriched":11,
 "curatedDossiers":len(ids),"sourcePages":len(s),"viewsCertified":0,"rightsCleared":0},ensure_ascii=False))
