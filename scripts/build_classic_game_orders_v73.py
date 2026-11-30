"""Export workorders with priority, exact original URL, missing view/rights gates.
Source and sprite licensing remains NOT CLEARED.
"""
from pathlib import Path
from urllib.parse import urlsplit
from collections import Counter
import json,csv,sys

folder=Path(__file__).resolve().parents[1]/"data/franchise/references"
d=json.loads((folder/"game-classic-platforms-v73.json").read_text(encoding="utf-8"))
src=d["sources"]
orders=[]
for r in d["records"]:
    hosts={urlsplit(src[s]["url"]).netloc.lower().removeprefix("www.") for s in r["sourceIds"]}
    is_specific=any(src[s]["role"]=="named_sprite_asset_page" for s in r["sourceIds"])
    manual=any(src[s]["role"]=="official_game_manual_pdf" for s in r["sourceIds"])
    urgent=r["kind"] in ("weapon","enemy","boss","creature") or is_specific
    risks=["inspect_actual_image_pixels","collect_opposite_view","confirm_same_platform_and_version","check_rights"]
    if len(hosts)<2:risks.append("find_independent_source_domain")
    if not (is_specific or manual):risks.append("find_subject_specific_image")
    if r["game"]=="AVP2DEMO":risks.append("do_not_inherit_demo_into_retail")
    if r["game"].startswith("ALIEN3"):risks.append("do_not_reuse_other_port_sprite")
    if r["game"]=="UNLEASH03":risks.append("confirm_synthetic_entity_and_device_resolution")
    orders.append({"id":r["id"],"game":r["game"],"name":r["name"],"kind":r["kind"],
                   "priority":"P0" if urgent else "P1",
                   "namedSpritePage":is_specific,"manualProof":manual,"domains":len(hosts),
                   "mainSourceUrl":src[r["sourceIds"][0]]["url"],
                   "missingViews":",".join(r["requiredViews"]),
                   "separableParts":",".join(r["atomicArtParts"]),
                   "nextGates":",".join(risks),"visuallyApproved":False})
orders.sort(key=lambda x:(x["priority"],not x["namedSpritePage"],x["game"],x["name"]))
if "--csv" in sys.argv:
    w=csv.DictWriter(sys.stdout,fieldnames=list(orders[0]));w.writeheader();w.writerows(orders)
else:
    print(json.dumps({"count":len(orders),"ready":0,"byGame":dict(Counter(r["game"] for r in orders)),"workorders":orders},ensure_ascii=False,indent=2))
