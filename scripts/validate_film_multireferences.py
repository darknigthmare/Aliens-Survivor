"""Structural source/angle QA for film dossiers; not a visual certifier."""
import json
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parents[1]
p=root/"data/franchise/references/films-multireference-v66.json"
d=json.loads(p.read_text(encoding="utf-8"))
assert d["schema_version"]==1 and d["version"]=="v0.66" and len(d["films"])==9
assert set(d["sources"])==set(d["sourceMetadata"])
assert all(u.startswith("https://") for u in d["sources"].values())
seen=set();counts=Counter();visuals=0
for r in d["records"]:
    assert r["id"] not in seen,r["id"]
    seen.add(r["id"])
    assert len(r["sourceIds"])>=2 and len(set(r["sourceIds"]))==len(r["sourceIds"])
    assert all(id in d["sources"] for id in r["sourceIds"])
    assert {x["sourceId"] for x in r["sourceLeads"]}==set(r["sourceIds"])
    assert all(x["exactFrameChecked"] is False for x in r["sourceLeads"])
    assert r["requiredViews"] and r["verifiedViews"]==[]
    assert r["productionAllowed"] is False and r["rights"]=="not_cleared"
    assert r["spriteStatus"]==r["animationStatus"]=="missing" and r["assetMatch"]=="unresolved"
    assert r["continuity"] in {f["code"] for f in d["films"]}
    counts[r["continuity"]]+=1
    for v in r["observedViews"]:
        assert v["sourceId"] in r["sourceIds"] and v["certified"] is False
        assert v["method"] in ("image_query_thumbnail","pdf_screenshot")
        if v["method"]=="pdf_screenshot":
            assert v["printedPage"]>=1 and v["pdfIndex"]==v["printedPage"]-1
        visuals+=1
assert len(seen)==d["review"]["dossiers"]>=115
assert all(f["records"]==counts[f["code"]]>=12 and f["verifiedViews"]==0 for f in d["films"])
assert d["review"]["partialVisualObservations"]==visuals==11
assert d["review"]["verifiedViews"]==d["review"]["finalSprites"]==d["review"]["rightsCleared"]==0
print({"films":len(d["films"]),"records":len(seen),"sourcePages":len(d["sources"]),"observed":visuals,"byFilm":dict(counts)})
