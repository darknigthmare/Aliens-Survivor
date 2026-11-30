import json,csv,sys
from pathlib import Path
d=json.loads((Path(__file__).resolve().parents[1]/"data/franchise/references/games-castes-weapons-multiref-v68.json").read_text())
out=[{"id":x["id"],"game":x["gameCode"],"kind":x["kind"],"name":x["name"],"priority":"P0" if x["kind"] in ("creature","weapon","boss") else "P1","viewsVerified":0} for x in d["targets"]]
out.sort(key=lambda x:(x["priority"],x["game"],x["name"]))
if "--csv" in sys.argv:
 w=csv.DictWriter(sys.stdout,fieldnames=list(out[0]));w.writeheader();w.writerows(out)
else:print(json.dumps({"count":len(out),"certified":0,"queue":out},ensure_ascii=False,indent=2))
