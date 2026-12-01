#!/usr/bin/env python3
"""Pin Alien_base exact 22 CPS2 sheet URLs and 12 Konami region leads; no licensed art."""
from pathlib import Path
import hashlib, json

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references"
SHA_CPS2="1898aae9cbde8ee63d8661999a2429a646a13764"
SHA_GX875="9624467f76a968243468579445a82297881028ae"

def gitsha(b): return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\x00"+b).hexdigest()

def validate():
    raw_c=(P/"capcom-cps2-named-sheets-v104.json").read_bytes()
    raw_g=(P/"konami-gx875-regional-sprite-matrix-v104.json").read_bytes()
    assert gitsha(raw_c)==SHA_CPS2,("capcom Alien_base source mirror",gitsha(raw_c))
    assert gitsha(raw_g)==SHA_GX875,("konami Alien_base source mirror",gitsha(raw_g))
    c=json.loads(raw_c)
    g=json.loads(raw_g)
    assert c["version"]==g["version"]=="v1.04"
    assert c["totals"]["listedAssets"]==24 and c["totals"]["namedPages"]==len(c["rows"])==22
    assert len(c["miscellanyIndexOnly"])==2 and c["totals"]["miscellaneousIndexOnly"]==2
    assert sum(x["archiveSection"]=="playable" for x in c["rows"])==3
    assert sum(x["archiveSection"]=="enemy_boss" for x in c["rows"])==19
    assert len({x["assetId"] for x in c["rows"]})==len({x["name"] for x in c["rows"]})==22
    for x in c["rows"]:
        assert x["sourceUrl"]=="https://www.spriters-resource.com/arcade/alienvspredator/asset/"+str(x["assetId"])+"/"
        assert x["sourceEvidenceState"]=="THIRD_PARTY_NAMED_SHEET_PAGE_EXISTS"
        assert len(x["atomicPartsToCheck"])>=4
        assert not x["sourcePixelFramesIndividuallyInspected"] and not x["sourceSheetFrameCountAudited"]
        assert not x["opposingOrOverheadViewAuthentic"] and not x["sourceRightsCleared"]
        assert not x["licensedSpriteCopied"] and not x["productionApproved"] and not x["gameplayImplemented"]
    named={x["name"]:x for x in c["rows"]}
    assert named["Alien Queen"]["assetId"]==102122
    assert named["Royal Guard"]["assetId"]==55355
    assert named["Power Loader"]["entityRole"]=="human_vehicle_equipment"
    assert named["Egg Chamber"]["entityRole"]=="hive_prop_not_biological_caste"
    assert sum(x["entityRole"].startswith("xeno_") for x in c["rows"])==11
    assert any(x["name"]=="Arachnoid" and x["status"]=="NO_SEPARATE_NAMED_SHEET_IN_CURRENT_INDEX" for x in c["negativeSourceFindings"])
    assert len(c["v97NamedSourceExactMappings"])==4
    assert c["totals"]["additionalNamedPageLocatorsComparedWithV97Four"]==18
    assert g["counts"]["regionalDifferenceDossiers"]==len(g["records"])==12
    assert len({x["id"] for x in g["records"]})==12
    for x in g["records"]:
        assert x["mediaRegionPair"]==["Aliens 1990 arcade USA/World","Aliens 1990 arcade Japan"]
        assert x["sourceIds"] and "faq" in x["sourceIds"] and all(id_ in g["sourceSet"] for id_ in x["sourceIds"])
        assert len(x["atomicComponentsToVerify"])>=3
        assert not x["visualEditionFramesInspected"] and not x["exactMameSetConfirmed"]
        assert not x["rightsCleared"] and not x["approvedViews"]
        assert not x["verifiedRetailSpriteFiles"] and not x["implementedInSurvivor"]
        assert not x["newOfficialXenoCaste"]
    queen=next(x for x in g["records"] if x["name"]=="Final Queen ranged attack")
    assert queen["variantAxis"]=="QUEEN_BOSS_PROJECTILE_VARIANT"
    assert {"western_breath_projectile","japanese_clone_image_projectile"}.issubset(queen["atomicComponentsToVerify"])
    assert all(g["antiMergeRules"].values())
    assert c["totals"]["approvedViews"]==g["counts"]["approvedSprites"]==g["counts"]["confirmedRetailFrames"]==0
    return {"ok":True,"version":"v1.04","CapcomNamedPages":22,"KonamiRegionLeads":12,
            "ApprovedPixels":0,"GitBlobs":[SHA_CPS2,SHA_GX875]}

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
