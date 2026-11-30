#!/usr/bin/env python3
"""Read-only mirror + provenance gate for Alien_base Fandom P0 v0.96."""
from pathlib import Path
import hashlib
import json

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-p0-identity-gates-v96.json"
SOURCE_GIT_BLOB="4c349826eea2c8bc64e3382b0c075aa90ecf8ae4"

def blob(data:bytes)->str:
    return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\x00"+data).hexdigest()

def validate():
    raw=P.read_bytes()
    assert blob(raw)==SOURCE_GIT_BLOB, ("Alien_base v96 mirror drift",blob(raw))
    d=json.loads(raw)
    old=json.loads((ROOT/"data/franchise/references/fandom-audit-triage-v92.json").read_text())
    original={(x["id"],x["name"]) for x in old["targets"] if x["priority"]=="P0_CONFIRM_ID_AND_MEDIA"}
    actual={(x["id"],x["name"]) for x in d["targets"]}
    assert d["version"]=="v0.96" and len(original)==len(actual)==11 and original==actual
    assert len(d["identityCollisionGuards"])==8
    for row in d["targets"]:
        assert row["originTriagePriority"]=="P0_CONFIRM_ID_AND_MEDIA"
        assert row["medium"] and row["identityBoundary"] and row["parts"] and row["next"]
        assert len(row["parts"])>=3 and len(row["parts"])==len(set(row["parts"]))
        assert row["sources"] and all(s["url"].startswith("https://") and s["level"] and s["scope"] for s in row["sources"])
        assert row["sourceState"]=="IDENTITY_RESEARCH_ONLY"
        assert not row["gameFrameCertified"] and not row["visual1to1Certified"]
        assert not row["sourceFramesApproved"] and not row["spriteFilesApproved"]
        assert not row["copyrightCleared"] and not row["newOfficialXenoCaste"] and not row["gameplayImplemented"]
    assert {g["id"] for g in d["identityCollisionGuards"]}.__len__()==8
    nonwiki=sum(any("avp.fandom.com" not in s["url"] for s in x["sources"]) for x in d["targets"])
    specific=sum(any(s["level"] in ("LICENSED_MANUFACTURER_PRODUCT_SPECIFIC","CREDITED_ARTIST_FINAL_CONCEPT") for s in x["sources"]) for x in d["targets"])
    assert nonwiki==d["counts"]["nonWikiPageLinked"]==8
    assert specific==d["counts"]["subjectSpecificArtistOrManufacturerSource"]==2
    assert d["counts"]["wikiOnlyTargets"]==3
    assert d["counts"]["identityCollisionGuards"]==8
    assert d["counts"]["approvedSprites"]==d["counts"]["newOfficialCastes"]==d["counts"]["gameplayImplemented"]==d["counts"]["visualFramesCertified"]==0
    return {"ok":True,"version":"v0.96","P0":11,"nonWikiSourceLinked":8,"wikiOnly":3,"sourceSpecificArtistOrManufacturer":2,"identityGuards":8,"spritesApproved":0,"sha":SOURCE_GIT_BLOB}

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
