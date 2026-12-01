#!/usr/bin/env python3
"""Verify Alien_base v101 60 P2 followups and four Dead by Daylight cosmetics by immutable blob SHA."""
from pathlib import Path
import hashlib
import json

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references"
SHA_GAPS="99c9977063043f17107ffbdba3fcbb910ded0927"
SHA_DBD="893c9e19b0782a505faa77680db4efec187bee57"

def gitsha(data):
    return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\x00"+data).hexdigest()

def validate():
    g=(P/"fandom-p2-remaining-crosswalk-v101.json").read_bytes()
    s=(P/"dbd-alien-costume-2026-identity-v101.json").read_bytes()
    assert gitsha(g)==SHA_GAPS, ("alien_base 60-source snapshot changed",gitsha(g))
    assert gitsha(s)==SHA_DBD, ("alien_base DBD snapshot changed",gitsha(s))
    d=json.loads(g)
    dd=json.loads(s)
    v99=json.loads((P/"fandom-p2-source-differential-v99.json").read_bytes())
    v100=json.loads((P/"fandom-p2-source-identity-v100.json").read_bytes())
    old_done={x["originId"] for x in v100["records"]}
    old={x["id"]:x for x in v99["rows"] if not x["backedBySpecificResearch"] and x["id"] not in old_done}
    actual={x["originId"]:x for x in d["records"]}
    assert len(old)==len(actual)==d["counts"]["previouslyUnresolved"]==60
    assert set(old)==set(actual)
    assert all(x["name"]==old[id_]["name"] for id_,x in actual.items())
    assert d["version"]=="v1.01"
    assert sum(bool(x["additionalSourceLinks"]) for x in actual.values())==d["counts"]["newSubjectSpecificResearchLeads"]==34
    assert sum(not bool(x["additionalSourceLinks"]) for x in actual.values())==d["counts"]["stillCategoryOnly"]==26
    assert sum(any(s["type"]=="PUBLISHER_CREATOR_OR_ORIGINAL_WORK_CONTEXT" for s in x["additionalSourceLinks"]) for x in actual.values())==d["counts"]["authoritativeContextLinks"]==8
    for x in actual.values():
        assert x["priorQaTaskIds"]==old[x["originId"]]["inheritExistingV98Tasks"]
        assert len(x["priorQaTaskIds"])==len(set(x["priorQaTaskIds"]))==6
        assert x["identityClassification"] and x["identityAndEditionWarning"]
        assert len(x["partCandidates"])>=4
        assert all(s["url"].startswith("https://") and s["id"] and s["type"] for s in x["additionalSourceLinks"])
        assert not x["sourceMediaIdentityVerified"] and not x["visualModel1to1Verified"]
        assert not x["licensedArtCopied"] and not x["rightsCleared"]
        assert not x["gameplayImplemented"] and not x["newOfficialXenoCaste"]
    assert all(d["counts"][k]==0 for k in ("approvedSprites","approvedViews","implementedEnemies","newOfficialCastes"))
    names={x["name"]:x for x in d["records"]}
    assert names["Beastbox"]["additionalSourceLinks"][0]["id"]=="beastbox"
    assert names["Megabox"]["additionalSourceLinks"][0]["id"]=="megabox"
    assert names["Tarkatan Xenomorph"]["identityClassification"]=="CROSSOVER_PLAYABLE_HYBRID"
    assert names["Multiburster (species)"]["identityClassification"]=="MULTIPLE_BIRTH_HYBRID_CONCEPT"
    assert names["Unnamed Xenomorph Predators"]["identityClassification"]=="HYPOTHETICAL_ILLUSTRATED_SPECIES"
    assert dd["version"]=="v1.01" and len(dd["cosVariants"])==4
    king=next(x for x in dd["cosVariants"] if x["name"]=="Xenomorph King")
    assert king["releasedOn"]=="2026-09-08"
    assert king["parts"]==["Crown Crest","King Mesoskeleton","Monstrous Claws"]
    assert dd["event"]["startDate"]=="2026-09-08" and dd["event"]["endDate"]=="2026-09-29"
    assert len(dd["event"]["additions"])==4 and not dd["event"]["approvedGameplayPort"]
    assert len(dd["identityGuards"])==3
    assert not dd["rightsCleared"] and not dd["approvedViews"]
    assert not dd["licensedFilesCopied"] and not dd["productionSpritesCreated"]
    assert not dd["gameplayIntegratedIntoSurvivor"] and dd["newOfficialXenoCastes"]==0
    return {"ok":True,"version":"v1.01","inspectedP2":60,"subjectSources":34,"categoryOnly":26,"creatorOrPublisherContext":8,"DBDOutfits":4,"SpritesApproved":0,"GitBlobs":[SHA_GAPS,SHA_DBD]}

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
