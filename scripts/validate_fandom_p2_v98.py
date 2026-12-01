#!/usr/bin/env python3
"""Mirror v98 128 Fandom P2 triage with no art or gameplay authorization."""
from pathlib import Path
from collections import Counter
import hashlib
import json

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-p2-media-edition-triage-v98.json"
SHA="10e89e2ce441a556ec7ae9b53951cd337ce377e9"

def blob(b: bytes) -> str:
    return hashlib.sha1(b"blob "+str(len(b)).encode("ascii")+b"\x00"+b).hexdigest()

def validate():
    raw=P.read_bytes()
    assert blob(raw)==SHA, ("alien_base v98 source drift",blob(raw))
    d=json.loads(raw)
    v92=json.loads((ROOT/"data/franchise/references/fandom-audit-triage-v92.json").read_text())
    original={x["id"]:x for x in v92["targets"] if x["priority"]=="P2_VERIFY_WIKI_ORIGIN"}
    actual={x["id"]:x for x in d["records"]}
    assert d["version"]=="v0.98" and len(original)==len(actual)==d["summary"]["p2Records"]==128
    assert set(original)==set(actual)
    assert all(original[id_]["name"]==row["name"] and original[id_]["taxonomy"]==row["originTaxonomy"] for id_,row in actual.items())
    assert len(d["evidenceSources"])==30
    assert all(s["url"].startswith(("https://","http://")) and s["strength"] and s["scope"] for s in d["evidenceSources"].values())
    for row in d["records"]:
        assert row["originPriority"]=="P2_VERIFY_WIKI_ORIGIN"
        assert row["sourceCategoryUrls"] and all(url.startswith("https://avp.fandom.com/") for url in row["sourceCategoryUrls"])
        assert row["additionalSourceIds"] and all(id_ in d["evidenceSources"] for id_ in row["additionalSourceIds"])
        assert len(row["visualAtomicParts"])>=4 and len(set(row["visualAtomicParts"]))==len(row["visualAtomicParts"])
        assert row["separationRule"] and row["identityKind"] and row["requiresOriginalEditionQA"]
        assert row["classificationCorrected"]==(row["originTaxonomy"]!=row["correctedTaxonomy"])
        assert not row["originalGameFrameConfirmed"] and not row["verifiedSourceVisualViews"]
        assert not row["licensedImageFiles"] and not row["rightsCleared"]
        assert not row["playableImplemented"] and not row["newOfficialXenoCaste"] and not row["productionApproved"]
        if row["printedCMOMTocMatch"]:
            assert row["correctedTaxonomy"]=="RPG_VEHICLE" and "RPG_2021_TOC" in row["additionalSourceIds"]
            assert row["printedCMOMTocMatch"]["printed"] and row["printedCMOMTocMatch"]["p"]>=80
    assert dict(Counter(x["originTaxonomy"] for x in d["records"]))==d["summary"]["byOriginTaxonomy"]
    assert dict(Counter(x["correctedTaxonomy"] for x in d["records"]))==d["summary"]["byCorrectedTaxonomy"]
    changes={x["name"] for x in d["records"] if x["classificationCorrected"]}
    assert changes=={"MX11A1 Hovertread Light Infantry Vehicle","XT-37 Stinger Fast Attack Vehicle"}
    assert d["summary"]["classificationCorrections"]==2
    assert d["summary"]["byCorrectedTaxonomy"]["RPG_VEHICLE"]==17
    assert d["summary"]["byCorrectedTaxonomy"]["TOY_SCULPT_NOT_CINEMA"]==10
    assert sum(x["subjectSpecificSourceCandidate"] for x in d["records"])==d["summary"]["subjectSpecificResearchLeads"]==21
    assert sum(bool(x["printedCMOMTocMatch"]) for x in d["records"])==d["summary"]["printedCMOMTocMatches"]==11
    assert sum(x["evidenceTier"]=="COMMUNITY_CATEGORY_ONLY" for x in d["records"])==d["summary"]["communityCategoryOnly"]==96
    dby={x["name"]:x for x in d["records"]}
    assert dby["Smart Shield"]["identityKind"]=="CUT_CONCEPT_AVP_2010_NEVER_SHIPPED"
    assert dby["Norbert (XL1)"]["identityKind"]=="SYNTHETIC_XENO_REPLICA_NOT_CASTE"
    assert "AVP2_MANUAL_2001" in dby["Predalien (LV-1201)"]["additionalSourceIds"]
    assert dby["The Matriarch"]["identityKind"]=="NAMED_QUEEN_BOSS_AVP2010"
    assert all(v is True for v in d["guards"].values())
    assert all(d["summary"][key]==0 for key in ("newGameSprites","approvedViews","gameplayImplemented","confirmedNewOfficialXenoCastes"))
    mismatched_path=ROOT/"data/franchise/references/avp2-image-title-collision-v98.json"
    mismatch_raw=mismatched_path.read_bytes()
    assert blob(mismatch_raw)=="32741b152f4f31372937c28f70c162f0985607e8", "alien_base visual quarantine mirror drift"
    mismatch=json.loads(mismatch_raw)
    assert mismatch["version"]=="v0.98" and len(mismatch["records"])==1
    bad=mismatch["records"][0]
    assert bad["mediaExpected"]["year"]==2001
    assert bad["mismatchedCandidate"]["actualYear"]==2007
    assert bad["mismatchedCandidate"]["actualMedia"]=="Aliens vs. Predator: Requiem"
    assert bad["conclusion"]=="REJECTED_AS_2001_GAME_VISUAL"
    assert not bad["currentImageIdentityCertified"] and not bad["visual1to1Certified"]
    assert not bad["licensedImageImported"] and mismatch["imagesCopied"]==0 and mismatch["gameSpriteApprovals"]==0
    return {"ok":True,"version":"v0.98","P2Leads":128,"focused":21,"bookTocMatches":11,"categoryOnly":96,"vehiclesCorrected":2,"approvedSprites":0,"GitBlob":SHA}

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
