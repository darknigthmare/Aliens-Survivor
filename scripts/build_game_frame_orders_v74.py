"""JSON/CSV source-based workorders; no copyrighted media acquisition."""
from pathlib import Path
from collections import Counter
from urllib.parse import urlsplit
import json,csv,sys
p=Path(__file__).resolve().parents[1]/"data/franchise/references/game-frame-evidence-v74.json"
d=json.loads(p.read_text());src=d["sources"]
out=[]
for r in d["records"]:
    domains={urlsplit(src[k]["url"]).netloc.removeprefix("www.") for k in r["sourceIds"]}
    gaps=["inspect_actual_gameplay_frame","find_opposite_view","match_same_region_or_platform","clear_rights"]
    if len(domains)<2:gaps.append("independent_host_needed")
    if not r["inspectedViews"]:gaps.append("no_thumbnail_yet")
    if r["work"] in ("KON90","TRILOGY96","ACT86US"):gaps.append("regional_variant_check")
    if r["work"]=="ACM02PS2":gaps.append("unreleased_prototype_only")
    out.append({"id":r["id"],"game":r["work"],"kind":r["kind"],"name":r["name"],
        "priority":"P0" if r["kind"] in ("creature","boss","weapon","version","prototype","concept") else "P1",
        "edition":r["edition"],"sourceUrl":src[r["sourceIds"][0]]["url"],
        "independentHosts":len(domains),"partialImageObserved":bool(r["inspectedViews"]),
        "viewsMissing":",".join(r["requiredViews"]),"spriteParts":",".join(r["separateSprites"]),
        "gates":",".join(gaps),"approved":False})
out.sort(key=lambda x:(x["priority"],not x["partialImageObserved"],x["game"],x["name"]))
if "--csv" in sys.argv:
 w=csv.DictWriter(sys.stdout,fieldnames=list(out[0]));w.writeheader();w.writerows(out)
else:print(json.dumps({"count":len(out),"ready":0,"byGame":dict(Counter(x["game"] for x in out)),"workorders":out},ensure_ascii=False,indent=2))
