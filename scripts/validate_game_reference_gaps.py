import json
from pathlib import Path
r=Path(__file__).resolve().parents[1]
d=json.loads((r/"data/franchise/references/games-castes-weapons-multiref-v68.json").read_text())
assert d["schema_version"]==1 and d["version"]=="v0.68"
assert len(d["games"])==d["review"]["games"]>=15
assert len(d["targets"])==d["review"]["researchTargets"]>=190
assert all(v.startswith("https://") for v in d["sources"].values())
ids=set()
for x in d["targets"]:
 assert x["id"] not in ids
 ids.add(x["id"])
 assert len(x["sourceIds"])>=2 and all(k in d["sources"] for k in x["sourceIds"])
 assert not x["verifiedViews"] and x["requiredViews"]
 assert x["productionAllowed"] is False and x["rights"]=="not_cleared"
 assert x["spriteStatus"]=="missing" and x["animationStatus"]=="missing"
 assert x["variantApproval"]=="pending_exact_platform_and_edition"
assert set(x["gameCode"] for x in d["targets"])==set(x["code"] for x in d["games"])
assert all(sum(x["gameCode"]==g["code"] for x in d["targets"])==g["targets"] for g in d["games"])
assert d["legacy"]["priorUnverifiedTotal"]==367
assert d["review"]["certifiedViews"]==d["review"]["finalSprites"]==d["review"]["rightsCleared"]==0
print({"games":len(d["games"]),"targets":len(ids),"sources":len(d["sources"]),"certified":0})
