#!/usr/bin/env python3
"""Verify primary creator concept provenance: never count artist posts as licensed sprite files."""
from pathlib import Path
import hashlib, json
ROOT=Path(__file__).resolve().parents[1]
FILE=ROOT/"data/franchise/references/dark-descent-creator-source-evidence-v95.json"
PIN="05bd451d16c02bd058db7c9a4ccda88474a66053"
def validate():
    raw=FILE.read_bytes()
    sha=hashlib.sha1(b"blob "+str(len(raw)).encode("ascii")+b"\0"+raw).hexdigest()
    assert sha==PIN,("Alien_base source drift",sha)
    d=json.loads(raw)
    assert d["version"]=="v0.95"
    assert len(d["sources"])==d["counts"]["creatorSourceUrls"]==11
    assert len(d["targets"])==d["counts"]["subjects"]==13
    assert len({x["name"] for x in d["targets"]})==13
    for s in d["sources"].values():
        assert s["url"].startswith("https://") and s["author"] and s["scope"]
    for row in d["targets"]:
        assert len(row["sourceIds"])>=2
        assert set(row["sourceIds"])<=set(d["sources"])
        assert len(row["partsToCheck"])>=4
        assert row["requiresDirectGameFrame"]
        assert row["originalConceptAvailable"]
        assert not row["approvedModelViews"] and not row["verifiedRetailAnimations"]
        assert not row["licensedArtFiles"] and not row["rightsCleared"]
        assert not row["newOfficialCaste"] and not row["gameplayImplemented"]
        assert not row["productionReady"]
    titan=next(x for x in d["targets"] if x["name"]=="Titan Xenomorph")
    assert titan["crossWikiTargetId"]=="fandom-v92-187"
    assert "TITAN_FINAL" in titan["sourceIds"] and "TITAN_INITIAL" in titan["sourceIds"]
    assert d["counts"]["approvedSprites"]==d["counts"]["officialNewCastes"]==0
    art=json.loads((ROOT/"data/art-backlog.v1.json").read_bytes())
    assert len(art["tasks"])==art["count"]==125
    return {"ok":True,"version":"v0.95","creatorSources":11,
            "sourceSubjects":13,"historicalArtTasks":125,
            "newProductionPNG":0,"newOfficialCastes":0}
if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
