#!/usr/bin/env python3
"""Verify exact Alien_base v102 media attribution for the last 26 P2, without sprite claims."""
import hashlib
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-p2-edition-source-closure-v102.json"
SHA="8592887d60fab3d6065dc9d370c9333f11e398e8"

def blob(b):
    return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\x00"+b).hexdigest()

def validate():
    raw=P.read_bytes()
    assert blob(raw)==SHA, ("alien_base v102 blob mismatch",blob(raw))
    d=json.loads(raw)
    v101=json.loads((ROOT/"data/franchise/references/fandom-p2-remaining-crosswalk-v101.json").read_bytes())
    original={x["originId"]:x for x in v101["records"] if not x["additionalSourceLinks"]}
    actual={x["originId"]:x for x in d["records"]}
    assert d["version"]=="v1.02"
    assert len(original)==len(actual)==26 and set(original)==set(actual)
    assert len({x["name"] for x in actual.values()})==26
    for id_,x in actual.items():
        assert x["name"]==original[id_]["name"]
        assert x["priorQaTaskIds"]==original[id_]["priorQaTaskIds"] and len(x["priorQaTaskIds"])==6
        assert x["linkedWork"] and x["identityClassification"] and x["identityGuard"] and x["sourceAttributionTier"]
        assert x["sourceLinks"] and all(z["url"].startswith("https://") and z["id"] and z["role"] for z in x["sourceLinks"])
        assert len(x["visualAtomicParts"])>=4 and len(set(x["visualAtomicParts"]))==len(x["visualAtomicParts"])
        assert not x["originalFrameCertified"] and not x["visual1to1Approved"]
        assert not x["rightsCleared"] and not x["licensedArtCopied"]
        assert not x["gameplayImplemented"] and not x["newOfficialXenoCaste"]
        assert not x["releaseOrSKUVerifiedForEveryVariant"]
    c=d["counts"]
    assert c["previous26CategoryOnly"]==c["workOrEditionAttributionAdded"]==c["stillExactPageOrSKUOrVisualUnverified"]==26
    asserted={"OFFICIAL_MANUFACTURER_CODE_LIST","REHOSTED_ORIGINAL_RPG_TEXT",
              "REHOSTED_ORIGINAL_RPG_TEXT_WITH_CONFLICT","ORIGINAL_PROSE_EXCERPT",
              "ORIGINAL_COMIC_ISSUE_SYNOPSIS"}
    assert sum(x["sourceAttributionTier"] in asserted for x in actual.values())==c["primaryOrDirectTextContext"]==9
    assert all(c[k]==0 for k in ("newQATasks","approvedSprites","approvedMultiViews","gameplayImplemented","newOfficialCastes"))
    names={x["name"]:x for x in d["records"]}
    assert "8 passengers" in names["UD-4B production model"]["identityGuard"]
    assert "15" in names["UD-4B production model"]["identityGuard"]
    assert names["Bone alien"]["identityClassification"]=="NIGHTMARE_IMAGERY_NOT_EXISTING_XENO_CASTE"
    assert names["Rattlewing"]["linkedWork"].startswith("Aliens: Phalanx")
    assert names["Warrior (USS Golgotha)"]["identityClassification"]=="PLAYABLE_JAGUAR_WARRIOR_INSTANCE"
    assert names["Aliens (Mega Construx)"]["sourceAttributionTier"]=="OFFICIAL_MANUFACTURER_CODE_LIST"
    assert all(d["guards"].values())
    return {"ok":True,"version":"v1.02","workOrBrandAttributed":26,"stillVisualQA":26,
            "sourceDirectContext":9,"newProductionAssets":0,"GitBlob":SHA}

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
