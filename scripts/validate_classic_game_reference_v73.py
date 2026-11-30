"""v0.73 documentary proof gate: 1999 manual, AVP2 retail/demo, Alien3 platform/port scopes.
This performs NO image matching, model verification, or rights clearance.
"""
import json
from collections import Counter
from pathlib import Path

root=Path(__file__).resolve().parents[1]
folder=root/"data/franchise/references"
d=json.loads((folder/"game-classic-platforms-v73.json").read_text(encoding="utf-8"))
p69=json.loads((folder/"games-asset-evidence-v69.json").read_text(encoding="utf-8"))
p72=json.loads((folder/"games-mobile-psp-evidence-v72.json").read_text(encoding="utf-8"))
assert d["schema_version"]==1 and d["version"]=="v0.73" and d["asOf"]=="2026-11-30"
sources=d["sources"]
assert len(sources)==d["review"]["sourcePageCount"]>=40
assert len({v["url"] for v in sources.values()})==len(sources)
assert all(v["url"].startswith("https://") and v["assetPixelsCompared"] is False and v["licensedForRedistribution"] is False for v in sources.values())
known={v["id"] for v in p69["records"]}|{v["id"] for v in p72["records"]}
ids=set()
counts=Counter()
for r in d["records"]:
    assert r["id"] not in ids,r["id"]
    ids.add(r["id"])
    assert len(r["sourceIds"])>=2 and len(set(r["sourceIds"]))==len(r["sourceIds"])
    assert all(k in sources for k in r["sourceIds"])
    assert r["parentId"] is None or r["parentId"] in known
    assert r["requiredViews"] and r["atomicArtParts"]
    assert not r["directlyInspectedPixelViews"] and not r["approvedViews"]
    assert r["rights"]=="not_cleared" and r["spriteImplemented"] is False and r["productionReady"] is False
    assert r["exactVersionMatched"] is False
    assert r["sourcePrecision"] in ("context_or_roster","item_specific_or_manual")
    assert r["independentDomains"]>=1
    counts[r["game"]]+=1
assert len(ids)==d["review"]["records"]>=125
assert len(counts)>=12 and dict(counts)==d["review"]["perGame"]
assert d["review"]["namedAssetOrManualRows"]==sum(r["sourcePrecision"]=="item_specific_or_manual" for r in d["records"])
assert d["review"]["linkedLegacy"]==sum(r["parentId"] is not None for r in d["records"])
assert all(d["review"][k]==0 for k in ("approvedAssetViews","exportedSprites","rightsCleared"))
assert len(d["review"]["pdfManualPagesInspected"])==1
m=d["review"]["pdfManualPagesInspected"][0]
assert m["sourceId"]=="manual00" and m["pagesZeroBased"]==[2,3,4,8]
def subset(game):
    return [r for r in d["records"] if r["game"]==game]
assert len(subset("AVP2DEMO"))==9
assert len([r for r in subset("AVP2DEMO") if "selectable" in r["name"]])==4
assert len([r for r in subset("AVP2MP") if r["kind"]=="class"])==16
assert len([r for r in subset("AVP2MP") if r["kind"]=="mode"])==8
assert next(r for r in subset("ALIEN3SMS") if r["name"]=="Two-player alternating")["releaseScope"]=="master_system_1992"
assert len(subset("ALIEN3GB"))==7
assert any(r["name"]=="Skeeter weapon" and r["game"]=="AVP99" and "ricochets" in r["documentedClaim"] for r in d["records"])
assert any("Synth Hugger"==r["name"] and "robots" not in r["documentedClaim"].lower() for r in d["records"])

# A sheet from one platform must never be attributed as evidence for another entity
# simply because it appears in the same site's platform catalogue.
boundaries={
    "ALIEN3GEN":({
        "Ripley Mega Drive":"genesisRipley",
        "Facehugger & Egg":"genesisHugger",
        "Xenomorph upright":"genesisUpright",
        "Xenomorph crouched":"genesisCrouch",
        "Xenomorph Guardian":"genesisGuardian",
    },["genesisIndex","alien3Overview"]),
    "ALIEN3SNES":({
        "Aliens/eggs/facehuggers sheet":"snesAliens",
        "Alien Mother sheet":"snesMother",
    },["snesManual","alien3Overview"]),
    "ALIEN3GB":({
        "Ripley top-down sheet":"gbRipley",
        "Aliens mixed enemy sheet":"gbAliens",
        "Prisoners sheet":"gbPrisoners",
        "Inventory Screen":"gbInventory",
        "Map Screen":"gbMap",
    },["gbIndex","alien3Overview"]),
}
for game,(assets,roots) in boundaries.items():
    for r in (a for a in d["records"] if a["game"]==game):
        expected=[assets[r["name"]],roots[0]] if r["name"] in assets else roots
        assert r["sourceIds"]==expected, f"{r['id']} has unrelated sprite evidence"
assert len(d["corpusWarnings"])>=8
print(json.dumps({"total":len(ids),"sources":len(sources),"perGame":dict(counts),"linked":d["review"]["linkedLegacy"],"verifiedViews":0},ensure_ascii=False))
