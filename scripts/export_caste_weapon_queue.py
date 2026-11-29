"""Print prioritized audit queue as JSON or CSV; not a production certification."""
from pathlib import Path
import json,sys,csv
p=Path(__file__).resolve().parents[1]/"data/franchise/references/caste-weapon-multiref-v67.json"
d=json.loads(p.read_text())
items=[]
for r in d["filmTargets"]:
  items.append({"id":r["id"],"work":r["continuity"],"name":r["name"],"category":r["kind"],"priority":r["triage"],"newSourcePages":len(r["referenceLeads"]),"missing":",".join(r["evidenceGapCodes"]),"ready":False})
for r in d["filmWeaponCandidates"]:
  items.append({"id":r["id"],"work":r["continuity"],"name":r["name"],"category":"weapon_candidate","priority":"P1_match_scene_and_view","newSourcePages":len(r["sourceIds"]),"missing":"film_frame_match,opposite_view,rights,animation","ready":False})
for r in d["legacyNeedsAudit"]:
  items.append({"id":r["id"],"work":r["origin"],"name":r["name"],"category":"legacy_inventory","priority":r["priority"],"newSourcePages":0,"missing":"original_source,verified_views,source_identity,rights","ready":False})
def pri(s):return (0 if s.startswith("P0") else 1,s)
items.sort(key=lambda x:(pri(x["priority"]),x["work"],x["name"],x["id"]))
if "--csv" in sys.argv:
  writer=csv.DictWriter(sys.stdout,fieldnames=list(items[0]))
  writer.writeheader();writer.writerows(items)
else:
  print(json.dumps({"count":len(items),"ready":0,"queue":items},ensure_ascii=False,indent=2))
