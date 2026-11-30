"""Validate v0.70 game release, named-asset evidence, and historical source corrections.
This validates documentary provenance only. Never certifies sprites, models or rights.
"""
from pathlib import Path
from collections import Counter
import json

root=Path(__file__).resolve().parents[1]
ref=root/"data/franchise/references"
data=json.loads((ref/"games-release-assets-v70.json").read_text(encoding="utf-8"))
prev=json.loads((ref/"games-asset-evidence-v69.json").read_text(encoding="utf-8"))
old=json.loads((ref/"games-castes-weapons-multiref-v68.json").read_text(encoding="utf-8"))
assert data["schema_version"]==1 and data["version"]=="v0.70"
assert data["asOf"]=="2026-11-30"
sources=data["sources"]
assert len(sources)==data["review"]["sourcePages"]
assert all(s["url"].startswith("https://") and s["visualAssetChecked"] is False and s["rights"]=="not_cleared" for s in sources.values())
assert len(set(s["url"] for s in sources.values()))==len(sources), "Duplicate source URL"
prior_ids={r["id"] for r in prev["records"]}|{r["id"] for r in old["targets"]}
ids=set()
groups=Counter()
for r in data["records"]:
    assert r["id"] not in ids, r["id"]
    ids.add(r["id"])
    assert r["referenceIds"] and all(k in sources for k in r["referenceIds"])
    assert r["parentLegacyId"] is None or r["parentLegacyId"] in prior_ids
    assert r["appearanceStatus"]=="requires_frame_level_multiview_audit"
    assert not r["approvedViews"] and not r["observedViews"]
    assert r["spriteImplemented"] is False and r["exactInGameModelApproved"] is False
    assert r["rights"]=="not_cleared" and r["requiredAngles"] and r["separableComponents"]
    assert r["kind"] in ("enemy","boss","weapon","class","cosmetic","deployable","equipment","environment","fx","attack","ability")
    assert r["confidence"] in ("confirmed_name","confirmed_patch_name","requires_exact_asset_confirmation")
    groups[r["game"]]+=1
assert len(ids)==data["review"]["records"]>=80
assert groups==Counter(data["review"]["byGame"])
assert len(groups)==data["review"]["gameFamilies"]==5
assert data["review"]["withPreviousID"]==sum(r["parentLegacyId"] is not None for r in data["records"])
assert data["review"]["provenanceConflicts"]==len(data["corrections"])>=5
assert all(data["review"][n]==0 for n in ("certifiedVisualViews","finalSprites","rightsCleared","retailModelsInspected"))
assert any(r["game"]=="AFE226" and r["name"]=="Warden" for r in data["records"])
assert any(r["game"]=="AFE226" and r["name"]=="Bulwark" and "automaton" in r["notes"] for r in data["records"])
assert any(r["game"]=="DARK23" and r["name"]=="Titan" for r in data["records"])
assert any(r["game"]=="PRIMAL02" and r["name"]=="Ground Worm" for r in data["records"])
assert any(r["game"]=="FTE21" and r["name"]=="2B1 Vajra" for r in data["records"])
v69_vajra=next(r for r in prev["records"] if r["id"]=="v69-fte21-011")
assert v69_vajra["name"]=="2B1 Vajra" and v69_vajra["previousName"]=="2N1 Vajra"
assert any(c.get("targetId")=="v69-fte21-011" and c.get("newName")=="2B1 Vajra" for c in prev["corrections"])
launch=next(g for g in data["continuity"] if g["game"]=="AFE226")
assert launch["releasedOn"]=="2026-08-25"
assert launch["switch2"]["state"]=="delayed_not_released" and launch["switch2"]["target"]=="early 2027"
assert set(launch["platformsConfirmed"])=={"PC","PS5","Xbox Series X|S"}
patch=[r for r in data["records"] if r["game"]=="AFE226" and r["releaseScope"]=="patch4_2026_11_24" and r["kind"]=="weapon"]
assert len(patch)==5 and len({r["name"] for r in patch})==5
pathogen=[r for r in data["records"] if r["game"]=="FTE21" and r["kind"]=="weapon"]
assert len(pathogen)==8
print(json.dumps({"releaseAdded":"Aliens: Fireteam Elite 2 (Aug 25 2026)","total":len(ids),"byGame":dict(groups),"patch4Weapons":len(patch),"pathogenWeapons":len(pathogen),"rightsCleared":0},ensure_ascii=False))
