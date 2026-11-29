"""v0.69 game source/asset evidence validation; sources are NOT production rights."""
from pathlib import Path
import json
from collections import Counter
root=Path(__file__).resolve().parents[1]
r=root/"data/franchise/references"
d=json.loads((r/"games-asset-evidence-v69.json").read_text(encoding="utf-8"))
base=json.loads((r/"games-castes-weapons-multiref-v68.json").read_text(encoding="utf-8"))
assert d["schema_version"]==1 and d["version"]=="v0.69"
assert len(d["records"])==d["review"]["items"]>=95
assert len(d["sources"])==d["review"]["sourcePages"]>=50
assert all(x["url"].startswith("https://") and x["rights"]=="not_cleared" for x in d["sources"].values())
assert len(set(x["url"] for x in d["sources"].values()))==len(d["sources"])
baseids={x["id"] for x in base["targets"]}
assert len(baseids)==228
ids=set()
seen=Counter()
for e in d["records"]:
 assert e["id"] not in ids,e["id"]
 ids.add(e["id"])
 assert e["sourceIds"] and len(e["sourceIds"])>=2
 assert len(set(e["sourceIds"]))==len(e["sourceIds"])
 assert all(k in d["sources"] for k in e["sourceIds"])
 assert e["parentV68Id"] is None or e["parentV68Id"] in baseids
 assert not e["verifiedViews"] and not e["productionAllowed"] and e["rights"]=="not_cleared"
 assert e["atomicNeeds"] and e["visualEvidenceStatus"]=="identified_source_not_asset_approved"
 assert e["sourcePrecision"] in ("asset_page_or_image","named_manual_or_guide","general_or_context")
 assert e["independentHosts"]>=1
 seen[e["gameCode"]]+=1
assert d["review"]["perGame"]==dict(seen)
assert d["review"]["linkedPriorV68"]==sum(bool(e["parentV68Id"]) for e in d["records"])
assert set(d["review"]["newGameBranches"])==set(seen)-{g["code"] for g in base["games"]}
assert len(d["observations"])==d["review"]["imageObservations"]==7
for o in d["observations"]:
 assert o["id"] in d["sources"] and d["sources"][o["id"]]["individualPixelsObserved"]
 assert o["productionApproved"] is False and o["rights"]=="not_cleared"
 assert any(e["gameCode"]==o["gameCode"] and e["name"]==o["target"] and o["id"] in e["sourceIds"] for e in d["records"])
assert all(d["review"][k]==0 for k in ("rightsCleared","verifiedViews","finalSprites","certifiedTurnarounds"))
corrected=next(t for t in base["targets"] if t["id"]=="v68-fte21-011")
assert corrected["previousName"]=="Pathogen Stalker" and "mutation unconfirmed" in corrected["name"]
assert any(c.get("targetId")=="v68-avp10-009" and c.get("status")=="disputed_rank_7_vs_9" for c in d["corrections"])
print({"records":len(ids),"sources":len(d["sources"]),"imageObservations":len(d["observations"]),"linkedV68":d["review"]["linkedPriorV68"],"newBranches":len(d["review"]["newGameBranches"])})
