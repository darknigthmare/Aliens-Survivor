#!/usr/bin/env python3
"""Pin three Konami GX875 1990 P0 boss candidate aliases to Alien_base, never certify community naming."""
import json, hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/konami-p0-boss-alias-crosswalk-v105.json"
SHA="a6e2aba068f2305f9548d760d4b8c4c9650e44a0"
def gitsha(b): return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\x00"+b).hexdigest()
def validate():
    raw=P.read_bytes()
    assert gitsha(raw)==SHA,("central v105 blob differs",gitsha(raw))
    d=json.loads(raw)
    p0=json.loads((ROOT/"data/franchise/references/fandom-p0-identity-gates-v96.json").read_bytes())
    region=json.loads((ROOT/"data/franchise/references/konami-gx875-regional-sprite-matrix-v104.json").read_bytes())
    original={x["id"]:x for x in p0["targets"]}
    assert d["version"]=="v1.05" and len(d["records"])==3
    assert len({x["v92Id"] for x in d["records"]})==3
    for x in d["records"]:
        assert x["v92Id"] in original and original[x["v92Id"]]["name"]==x["communityName"]
        assert x["gameTitle"]=="Aliens" and x["developer"]=="Konami" and x["year"]==1990
        assert x["platform"]=="GX875 arcade"
        assert "guide" in x["sourceIds"] and all(id_ in d["evidenceSources"] for id_ in x["sourceIds"])
        assert len(x["atomicParts"])>=4 and len(set(x["atomicParts"]))==len(x["atomicParts"])
        assert x["stages"] and x["gameplayByStage"] and x["remainingContradictions"]
        assert not x["approvedOriginalFrames"] and not x["licensedArtImported"]
        assert not x["gameplayImplemented"] and not x["newOfficialXenoCaste"]
    assert d["counts"]["existingP0IdsCovered"]==3
    assert sum(x["claimedMatchStatus"].startswith("STRONG") for x in d["records"])==d["counts"]["strongCandidateAliases"]==2
    assert sum(x["claimedMatchStatus"]=="POSSIBLE_SCENE_MATCH_IDENTITY_UNRESOLVED" for x in d["records"])==d["counts"]["ambiguousCandidateAliases"]==1
    egg=next(x for x in d["records"] if x["communityName"]=="Egg-shaped Alien")
    assert len(egg["gameplayByStage"])==2 and {"5","7"}=={x["stage"] for x in egg["gameplayByStage"]}
    assert "orbiting_pod_individual" in egg["atomicParts"]
    wall=next(x for x in d["records"] if x["communityName"]=="Walled alien")
    assert "bouncing_cocoon_projectile" in wall["atomicParts"]
    assert {"left_tentacle_segments","right_tentacle_segments"}.issubset(wall["atomicParts"])
    assert region["version"]=="v1.04" and any(x["name"]=="Final Queen ranged attack" for x in region["records"])
    assert all(d["prohibitions"].values())
    assert all(d["counts"][key]==0 for key in ("newOfficialCastes","approvedOriginalFrames","licensedSpritePNGs","gameplayImplemented"))
    return {"ok":True,"version":"v1.05","historicalP0Refs":3,"plausibleAliases":2,
            "ambiguous":1,"approvedFrames":0,"GitBlob":SHA}
if __name__=="__main__": print(json.dumps(validate(),ensure_ascii=False,indent=2))
