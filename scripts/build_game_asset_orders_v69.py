"""Generate reproducible source workorders without copying source media."""
from pathlib import Path
import json,sys,csv
d=json.loads((Path(__file__).resolve().parents[1]/"data/franchise/references/games-asset-evidence-v69.json").read_text(encoding="utf-8"))
obs=set((o["gameCode"],o["target"]) for o in d["observations"])
order=[]
for e in d["records"]:
 tier="P0" if e["kind"] in ("creature","boss","weapon","projectile","fx") else "P1"
 if e["sourcePrecision"]=="general_or_context": tier="P0"
 order.append({"id":e["id"],"game":e["gameCode"],"name":e["name"],"kind":e["kind"],
  "priority":tier,"source_precision":e["sourcePrecision"],"independent_hosts":e["independentHosts"],
  "links":len(e["sourceIds"]),"partial_image_observed":(e["gameCode"],e["name"]) in obs,"views_verified":0,
  "next_action":"find_exact_game_build_and_asset_frame_then_opposite_view"})
order.sort(key=lambda x:(x["priority"],x["source_precision"],x["game"],x["name"]))
if "--csv" in sys.argv:
 out=csv.DictWriter(sys.stdout,fieldnames=list(order[0]));out.writeheader();out.writerows(order)
else:
 print(json.dumps({"count":len(order),"assetsCertified":0,"orders":order},ensure_ascii=False,indent=2))
