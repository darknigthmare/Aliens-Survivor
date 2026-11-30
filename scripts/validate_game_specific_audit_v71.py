"""v0.71: validate game-specific evidence obligations, not graphical fidelity."""
from pathlib import Path
from collections import Counter
import json
root=Path(__file__).resolve().parents[1]
p=root/"data/franchise/references/games-specific-audit-v71.json"
d=json.loads(p.read_text(encoding="utf-8"))
assert d["schema_version"]==1 and d["version"]=="v0.71" and d["asOf"]=="2026-11-30"
assert len(d["records"])==d["review"]["recordCount"]>=85
assert len(d["sources"])==d["review"]["sources"]>=25
assert len({s["url"] for s in d["sources"].values()})==len(d["sources"])
assert all(s["url"].startswith("https://") for s in d["sources"].values())
ids=set();count=Counter();timed=0
for r in d["records"]:
    assert r["id"] not in ids,r["id"]
    ids.add(r["id"])
    assert r["game"] in d["editionPolicies"]
    assert r["sourceIds"] and len(set(r["sourceIds"]))==len(r["sourceIds"])
    assert all(k in d["sources"] for k in r["sourceIds"])
    assert r["releaseScope"] and r["kind"] and r["name"]
    assert r["verifiedViews"]==[] and r["observedViews"]==[]
    assert r["productionReady"] is False and r["assetPresentInRepo"] is False
    assert r["spriteAndAnimationStatus"]=="not_generated" and r["rights"]=="not_cleared"
    assert r["missingViews"] and r["actionables"]
    assert r["sourcePrecision"] in ("subject_named","timestamp_chapter_only","game_context")
    if r["chapterTime"]:
        h=r["chapterTime"].split(":")
        assert len(h) in (2,3) and all(x.isdigit() for x in h)
        assert r["chapterTimeReview"]=="video_description_only_not_frame_inspected"
        timed+=1
    else:
        assert r["chapterTimeReview"] is None
    count[r["game"]]+=1
assert dict(count)==d["review"]["perGame"]
assert timed==d["review"]["videoChapterAnchors"]
assert d["review"]["sourceUrlsUnique"]==len(d["sources"])
assert all(d["review"][k]==0 for k in ("individualSpriteAssetsCertified","approvedViews","productionReadyCount","rightsCleared","visualPreviewObservations"))
assert len(d["corrections"])>=6
assert d["editionPolicies"]["ROGUE25"]!=d["editionPolicies"]["ROGUE24"]
assert any(x["game"]=="ROGUE25" and x["name"]=="M41 Pulse Rifle" and "M41A" in x["sourceClaim"] for x in d["records"])
assert len([x for x in d["records"] if x["game"]=="INF11" and x["kind"]=="boss"])==5
assert len([x for x in d["records"] if x["game"]=="ACM13" and x["kind"]=="cosmetic" and x["variantOf"] and "ACM13_" in x["variantOf"]])>=9
print(json.dumps({"records":len(ids),"sources":len(d["sources"]),"videos":timed,"byGame":dict(count),"verifiedViews":0},ensure_ascii=False))
