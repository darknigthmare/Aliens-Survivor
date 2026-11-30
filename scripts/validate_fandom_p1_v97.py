#!/usr/bin/env python3
"""Read-only pinned mirror of 26 v97 Alien_base media-specific P1 sources."""
from pathlib import Path
import hashlib
import json

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-p1-manual-arcade-source-audit-v97.json"
SHA="749ed8fd3b2aa441336a259c1741f19cd1b53a4f"

def gitsha(data):
    return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\x00"+data).hexdigest()

def validate():
    raw=P.read_bytes()
    assert gitsha(raw)==SHA, ("Alien_base P1 mirror drift",gitsha(raw))
    d=json.loads(raw)
    old=json.loads((ROOT/"data/franchise/references/fandom-audit-triage-v92.json").read_bytes())
    original={(x["id"],x["name"]) for x in old["targets"] if x["priority"]=="P1_MULTIREF_PARTS"}
    actual={(x["id"],x["name"]) for x in d["records"]}
    assert d["version"]=="v0.97" and len(original)==len(actual)==26 and original==actual
    assert len(d["sources"])==32 and d["counts"]["namedCapcomSpriteIndexes"]==4
    for s in d["sources"].values():
        assert s["url"].startswith("https://") and s["type"] and s["note"]
    for row in d["records"]:
        assert row["originPriority"]=="P1_MULTIREF_PARTS"
        assert row["identityKind"] and row["mediaEdition"] and row["sourceBoundary"]
        assert row["sourceIds"] and all(id_ in d["sources"] for id_ in row["sourceIds"])
        assert len(row["partsToCheck"])>=4 and len(set(row["partsToCheck"]))==len(row["partsToCheck"])
        assert row["researchOnly"] and not row["gameFramesCertified"]
        assert not row["visual1to1Certified"] and not row["rightsCleared"]
        assert not row["approvedViews"] and not row["licensedSpriteFiles"]
        assert not row["implementedGameplay"] and not row["certifiedOfficialCaste"]
    manual={x["name"] for x in d["records"] if x["manualGameMechanicsConfirmed"]}
    assert manual=={"Carrier","Ravager","Pred-Gun","Killscreen Generator"}
    for x in d["records"]:
        if x["name"] in manual:
            assert {"EXT_MANUAL_EN","EXT_MANUAL_FR"}.issubset(x["sourceIds"]) and x["documentedFacts"]
    for name in ("Chrysalis","Defender","Razor Claws","Smasher"):
        row=next(x for x in d["records"] if x["name"]==name)
        assert any(d["sources"][k]["type"]=="THIRD_PARTY_SUBJECT_SPRITE_INDEX" for k in row["sourceIds"])
    assert next(x for x in d["records"] if x["name"]=="Alien Chameleon")["identityKind"]=="UNPRODUCED_ALIEN3_SCRIPT_VARIANT"
    assert next(x for x in d["records"] if x["name"]=="Infectoid")["identityKind"]=="GAME_INFECTED_HOST"
    assert next(x for x in d["records"] if x["name"]=="Blue Moon Centipede")["identityKind"]=="PROSE_NON_XENO_HOST_AND_DERIVED_VARIANT"
    assert all(d["counts"][key]==0 for key in ("approvedSprites","approvedViews","implementedCharacters","officialNewCastes"))
    return {"ok":True,"version":"v0.97","P1":26,"manualMechanics":4,"CapcomNamedSheets":4,"sourceLinks":32,"approvedSprites":0,"GitBlob":SHA}

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
