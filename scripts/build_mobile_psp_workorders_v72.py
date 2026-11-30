"""Build actionable multi-view tasks with strict exclusion and evidence quality gates."""
from pathlib import Path
from urllib.parse import urlsplit
from collections import Counter
import csv,json,sys
folder=Path(__file__).resolve().parents[1]/"data/franchise/references"
doc=json.loads((folder/"games-mobile-psp-evidence-v72.json").read_text(encoding="utf-8"))
src=doc["sources"]
rows=[]
for x in doc["records"]:
    hosts={urlsplit(src[s]["url"]).netloc.lower().removeprefix("www.") for s in x["sourceIds"]}
    specific=any(src[s]["type"]=="screenshot_subject" for s in x["sourceIds"])
    needs_second=len(hosts)<2
    p0=x["kind"] in ("creature","boss","weapon","vehicle","deployable","character") or not specific
    gaps=["inspect_original_gameplay_pixels","match_exact_platform_build","collect_opposite_view","clear_asset_rights"]
    if needs_second:gaps.append("find_second_independent_domain")
    if not specific:gaps.append("find_item_specific_screenshot")
    if x["locationInVideo"]:gaps.append("inspect_video_timecode")
    rows.append({"id":x["id"],"game":x["game"],"name":x["name"],"kind":x["kind"],
                 "priority":"P0" if p0 else "P1","sources":len(x["sourceIds"]),
                 "independent_domains":len(hosts),"named_screenshot_page":specific,
                 "video_time":x["locationInVideo"]["timestamp"] if x["locationInVideo"] else "",
                 "evidence_gaps":",".join(gaps),
                 "asset_components":",".join(x["missingTechnicalComponents"]),
                 "ready":False})
rows.sort(key=lambda x:(x["priority"],not x["named_screenshot_page"],x["game"],x["name"]))
if "--csv" in sys.argv:
    w=csv.DictWriter(sys.stdout,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
else:
    print(json.dumps({"count":len(rows),"ready":0,"byGame":dict(Counter(x["game"] for x in rows)),
                       "hardGameplayExclusions":len(doc["exclusions"]),"workorders":rows},
                     ensure_ascii=False,indent=2))
