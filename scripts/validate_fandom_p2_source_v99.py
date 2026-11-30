#!/usr/bin/env python3
"""Verify byte-identical Alien_base v99 96-P2 source overlay and no sprite production claims."""
from pathlib import Path
import hashlib
import json

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-p2-source-differential-v99.json"
EXPECTED_SHA="19b87047659d9709962f905cc6ef5815e60b19b4"

def blob(b:bytes)->str:
    return hashlib.sha1(b"blob "+str(len(b)).encode("ascii")+b"\x00"+b).hexdigest()

def validate():
    raw=P.read_bytes()
    assert blob(raw)==EXPECTED_SHA,("Alien_base v99 source blob mismatch",blob(raw))
    d=json.loads(raw)
    v98=json.loads((ROOT/"data/franchise/references/fandom-p2-media-edition-triage-v98.json").read_bytes())
    original={x["id"]:x for x in v98["records"] if x["evidenceTier"]=="COMMUNITY_CATEGORY_ONLY"}
    current={x["id"]:x for x in d["rows"]}
    assert d["version"]=="v0.99" and len(original)==len(current)==96
    assert set(original)==set(current)
    for id_,x in current.items():
        prev=original[id_]
        assert x["name"]==prev["name"] and x["originalTaxonomy"]==prev["correctedTaxonomy"],id_
        assert x["legacyV98SourceIds"]==prev["additionalSourceIds"],id_
        assert x["correctedOriginalWikiCategoryUrls"]==prev["sourceCategoryUrls"],id_
        erroneous="GAME_CATEGORY" in prev["additionalSourceIds"] and prev["correctedTaxonomy"] in ("HOST_NOT_CASTE","NONXENO_FAUNA_OR_SPECIES","CROSSOVER_UNIVERSE")
        assert x["legacyWrongGenericGameCategory"]==erroneous,id_
        assert len(x["visualAtomicParts"])>=4 and len(set(x["visualAtomicParts"]))==len(x["visualAtomicParts"]),id_
        assert x["sourceConfidence"] and x["identityEditionWarning"],id_
        assert x["backedBySpecificResearch"]==bool(x["supplementalSourceUrls"]),id_
        assert all(url.startswith("https://") for url in x["supplementalSourceUrls"]),id_
        assert x["inheritExistingV98Tasks"]==[f"fandom-v98-{id_}-qa-{i:02d}" for i in range(1,7)],id_
        assert not x["mediumSpecificFrameCertified"] and not x["visual1to1Approved"],id_
        assert not x["licensedArtCopied"] and not x["rightsCleared"],id_
        assert not x["newPlayableEnemy"] and not x["officialNewCaste"],id_
    s=d["summary"]
    assert s["categoryOnlyBaseline"]==96
    assert sum(x["legacyWrongGenericGameCategory"] for x in current.values())==s["falseGenericVideoGameCategory"]==44
    assert sum(x["backedBySpecificResearch"] for x in current.values())==s["sourceSpecificFollowups"]==25
    assert s["stillOriginalWorkUnresolved"]==71 and s["alreadyExistingV98QAOrdersRetained"]==576
    by_name={x["name"]:x for x in current.values()}
    assert by_name["Bud (Genna)"]["identityClassification"]=="YOUNG_KALISK_SAME_SPECIES"
    assert by_name["Bone Bison"]["sourceConfidence"]=="DIRECT_CREATOR_AND_DIRECTOR"
    assert by_name["Goreburster (Kidnapped)"]["identityClassification"]=="COMIC_NAMED_LATER_RPG_ABERRANT_BURSTER"
    assert by_name["Razor Grass"]["identityClassification"]=="GENNA_HAZARDOUS_PLANT"
    assert by_name["The Dragon"]["identityClassification"]=="NAMED_RUNNER_SINGLE_INDIVIDUAL"
    assert by_name["The Alien (USSCS Snark)"]["identityClassification"]=="ALTERNATE_SCREENPLAY_CREATURE_NONFILM"
    assert all(s[k]==0 for k in ("approvedSprites","certifiedImages","newOfficialCastes","implementedEnemies"))
    assert all(d["guards"].values())
    return {"ok":True,"version":"v0.99","reviewed":96,"wrongSourceCategory":44,"focused":25,"unresolved":71,"existingQAReferenced":576,"spriteApprovals":0,"sha":EXPECTED_SHA}

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
