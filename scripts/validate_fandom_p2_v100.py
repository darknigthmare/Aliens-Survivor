#!/usr/bin/env python3
"""Pin Alien_base v100 11 additional media identity leads and no approved assets."""
import json, hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-p2-source-identity-v100.json"
SHA="078510635917ba46a396884d7c0531855664698a"
def gitsha(b): return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\x00"+b).hexdigest()
def validate():
    raw=P.read_bytes()
    assert gitsha(raw)==SHA
    d=json.loads(raw)
    old=json.loads((ROOT/"data/franchise/references/fandom-p2-source-differential-v99.json").read_bytes())
    pending={x["id"]:x for x in old["rows"] if not x["backedBySpecificResearch"]}
    assert len(pending)==71 and d["version"]=="v1.00" and len(d["records"])==11
    assert len({x["originId"] for x in d["records"]})==11
    for x in d["records"]:
        assert x["originId"] in pending and x["name"]==pending[x["originId"]]["name"]
        assert x["sourceUrls"] and len(x["sourceUrls"])>=2
        assert all(y["url"].startswith("https://") for y in x["sourceUrls"])
        assert len(x["partsToValidate"])>=4
        assert x["verificationStatus"]=="SECONDARY_SPECIFIC_RESEARCH_NOT_PRIMARY_FRAME"
        assert not x["firstPartyMediaFrameVerified"] and not x["productArtworkLicensed"]
        assert not x["approvedViews"] and not x["productionAllowed"]
        assert not x["gameplayImplemented"] and not x["newOfficialXenoCaste"]
    assert d["counts"]["v99RemainingBefore"]==71
    assert d["counts"]["additionalSubjectIdentitiesTriaged"]==11
    assert d["counts"]["remainingCategoryOnlyOrWithoutSpecificSource"]==60
    assert all(d["counts"][key]==0 for key in ("officialNewCastes","approvedSprites","implementedCharacters"))
    return {"ok":True,"version":"v1.00","originalRecordsReviewed":11,"remaining":60,"approvedSprites":0,"GitBlob":SHA}
if __name__=="__main__": print(json.dumps(validate(),ensure_ascii=False,indent=2))
