"""Produce structured per-asset research orders; no image downloading or model certification."""
from pathlib import Path
import json,sys,csv
root=Path(__file__).resolve().parents[1]
doc=json.loads((root/"data/franchise/references/games-release-assets-v70.json").read_text(encoding="utf-8"))
orders=[]
for r in doc["records"]:
    kind=r["kind"]
    priority="P0" if kind in ("enemy","boss","weapon","deployable","fx") else "P1"
    if r["confidence"]=="requires_exact_asset_confirmation": priority="P0"
    if r["game"]=="AFE226" and r["releaseScope"]=="patch4_2026_11_24":priority="P0"
    orders.append({
        "id":r["id"],"game":r["game"],"name":r["name"],"kind":kind,
        "priority":priority,"release":r["releaseScope"],"sourceCount":len(r["referenceIds"]),
        "priorId":r["parentLegacyId"] or "",
        "requires":",".join(r["requiredAngles"]),
        "separateParts":",".join(r["separableComponents"]),
        "nextStep":"verify_exact_game_model_and_opposite_angle_then_rights",
        "visualCertified":False
    })
orders.sort(key=lambda r:(r["priority"],r["game"],r["kind"],r["name"]))
if "--csv" in sys.argv:
    w=csv.DictWriter(sys.stdout,fieldnames=list(orders[0]))
    w.writeheader()
    w.writerows(orders)
else:
    print(json.dumps({"count":len(orders),"certified":0,"byGame":doc["review"]["byGame"],"workorders":orders},ensure_ascii=False,indent=2))
