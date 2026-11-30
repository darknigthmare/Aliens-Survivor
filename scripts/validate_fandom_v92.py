#!/usr/bin/env python3
"""Read-only validation of 214 Fandom leads and 1,284 review-only workorders."""
from pathlib import Path
from collections import Counter
import hashlib
import importlib.util
import json

ROOT=Path(__file__).resolve().parents[1]
PINS={
    "data/franchise/references/fandom-audit-triage-v92.json":"c16b82f80dd9bba2f84a700d055b197f0d30c816",
    "data/franchise/references/alien-earth-maginot-entity-separation-v92.json":"f8bfe04d375767737f9304f6f0837e9f692864f9",
    "data/franchise/references/fandom-media-taxonomy-seed-v92.json":"abc773471dc612ed6e08c795c8c24bdcbdcd26ad",
}
def load(path):
    return json.loads((ROOT/path).read_bytes())
def git_blob(data):
    return hashlib.sha1(b"blob "+str(len(data)).encode("ascii")+b"\0"+data).hexdigest()

def validate():
    for path,sha in PINS.items():
        assert git_blob((ROOT/path).read_bytes())==sha,("alien_base byte identity",path)
    d=load("data/franchise/references/fandom-audit-triage-v92.json")
    s=load("data/franchise/references/fandom-media-taxonomy-seed-v92.json")
    e=load("data/franchise/references/alien-earth-maginot-entity-separation-v92.json")
    assert s["counts"]["taxonomyCategories"]==13
    assert s["counts"]["categoryNameAppearances"]==224
    assert s["counts"]["selectedUniqueCandidates"]==len(s["targets"])==214
    assert len(d["targets"])==214 and d["version"]=="v0.92"
    assert d["counts"]["historicalJsonCompared"]==97
    assert d["counts"]["additionalAddendaCompared"]==16
    assert d["counts"]["centralEntitiesCompared"]==652
    assert d["counts"]["approvedViews"]==d["counts"]["spritesProduced"]==d["counts"]["canonicalCastesEstablished"]==0
    assert d["counts"]["evidenceStatus"]=={
        "EXACT_ENTITY_NAME_NOT_EQUIVALENCE":24,
        "STRUCTURED_RESEARCH_IN_OLD_OR_NEW_FILE":33,
        "TEXT_ONLY_NOT_STRUCTURED":13,
        "NO_EXACT_LEAD_IN_CHECKED_JSON_NEEDS_ALIAS_AUDIT":144}
    assert d["counts"]["priority"]=={
        "P0_CONFIRM_ID_AND_MEDIA":11,"P1_MULTIREF_PARTS":26,
        "P2_VERIFY_WIKI_ORIGIN":128,"P3_NO_DUPLICATE":49}
    ids=set()
    for row in d["targets"]:
        assert row["id"] not in ids
        ids.add(row["id"])
        assert len(row["qaStages"])==6 and row["sourceCategoryUrls"]
        assert all(u.startswith("https://avp.fandom.com/") for u in row["sourceCategoryUrls"])
        assert not row["primaryEvidencePassed"] and not row["gameplayImplemented"]
        assert not row["rightsCleared"] and not row["newOfficialCaste"]
        assert not row["approvedViews"] and not row["verifiedFrames"] and not row["licensedSpriteFiles"]
        assert row["fandomOnlyNotProofOfOfficialName"]
    assert ids=={x["id"] for x in s["targets"]}
    assert len(e["records"])==7
    assert e["counts"]["MaginotDistinctSpecimenLeads"]==5
    assert e["counts"]["nonXenomorphMaginotTypes"]==4
    assert e["counts"]["canonicalNewXenoCastes"]==0
    assert all(not x["screenFrameVerified"] and not x["canonicalXenoCasteCreated"] for x in e["records"])
    original=load("data/art-backlog.v1.json")
    assert original["count"]==len(original["tasks"])==125
    library=ROOT/"scripts/export_fandom_v92.py"
    spec=importlib.util.spec_from_file_location("fandom_workorders_v92",library)
    assert spec and spec.loader
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    orders=list(mod.workorders())
    counts=mod.summary(orders)
    assert counts["totalReviewOnlyWorkorders"]==1284
    assert len({x["taskId"] for x in orders})==1284
    assert len({x["entityId"] for x in orders})==214
    assert counts["approvedSpritePNGs"]==counts["newBiologicalCastesCertified"]==0
    assert Counter(x["priority"] for x in orders if x["stage"]=="identify_exact_title_version_character_or_object")=={
        "P0_CONFIRM_ID_AND_MEDIA":11,"P1_MULTIREF_PARTS":26,
        "P2_VERIFY_WIKI_ORIGIN":128,"P3_NO_DUPLICATE":49}
    assert all(x["status"]=="MISSING" and not x["spriteProduced"] and not x["licenseCleared"]
               and not x["productionAllowed"] and not x["confirmedNewCaste"]
               and x["completionEvidence"]=="NONE" for x in orders)
    return {"ok":True,"version":"v0.92","sourceNames":214,"historicJsonCrosscheck":97,
            "additionalAddendaCrosscheck":16,"newQAOrders":1284,
            "earthSpeciesLeadCount":5,"approvedSprites":0,"newOfficialCastes":0}

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
