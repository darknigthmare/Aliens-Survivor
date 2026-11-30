"""Generate source-specific workorders; do not download licensed media."""
from pathlib import Path
from collections import Counter
import json,csv,sys
d=json.loads((Path(__file__).resolve().parents[1]/"data/franchise/references/games-specific-audit-v71.json").read_text(encoding="utf-8"))
rows=[]
for r in d["records"]:
    if r["kind"] in ("boss","creature","weapon","attack") or r["risk"] in ("edition_split_required","secondary_name_no_individual_screenshot","community_build_report_not_cut_content"):
        pri="P0"
    else:
        pri="P1"
    rows.append({
        "id":r["id"],"game":r["game"],"name":r["name"],"kind":r["kind"],
        "priority":pri,"release":r["releaseScope"],"sources":len(r["sourceIds"]),
        "sourcePrecision":r["sourcePrecision"],"videoLocator":r["chapterTime"] or "",
        "viewsMissing":",".join(r["missingViews"]),
        "partsNeeded":",".join(r["actionables"]),
        "risk":r["risk"],"productionReady":False,
        "nextAction":"inspect_individual_retail_asset_frame_and_opposite_view; review_rights"
    })
rows.sort(key=lambda x:(x["priority"],x["game"],x["kind"],x["name"]))
if "--csv" in sys.argv:
    w=csv.DictWriter(sys.stdout,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
else:
    print(json.dumps({"count":len(rows),"ready":0,"perGame":dict(Counter(x["game"] for x in rows)),"workorders":rows},ensure_ascii=False,indent=2))
