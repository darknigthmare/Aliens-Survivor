import json
from pathlib import Path
from urllib.parse import urlparse
root = Path(__file__).resolve().parents[1] / "data/franchise"
m = json.loads((root / "evidence-batch-v58.json").read_text())
ids, observed, used = set(), set(), set()
retro = []
for category, count in m["counts"].items():
    d = json.loads((root / "references" / f"evidence-{category}-v58.json").read_text())
    assert len(d["records"]) == count, category
    for r in d["records"]:
        assert r["id"] not in ids
        ids.add(r["id"])
        assert r["sourceIds"] and r["verifiedViews"] == [] and r["productionAllowed"] is False
        assert r["rights"] == "not_cleared"
        for s in r["sourceIds"]:
            u = d["sources"][s]
            assert urlparse(u).scheme == "https" and urlparse(u).netloc
            used.add(s)
        if category == "retro" and r.get("access"):
            retro.append(r)
        for v in r.get("observedViews", []):
            assert r["evidenceStatus"] == "direct_image_inspected"
            assert v["url"].startswith("https://") and v["observations"] and not v["productionAllowed"]
            observed.add((r["id"], v["url"]))
assert len(ids) == m["totalReferenceRows"]
assert len(used) == m["sourceCount"]
assert len(retro) == m["retro"]["individualPagesAttempted"]
assert sum(r["access"] == "metadata_page_opened" for r in retro) == m["retro"]["metadataPagesOpened"]
assert sum(r["access"] == "403_forbidden" for r in retro) == m["retro"]["blockedPages"]
assert observed == {(r["recordId"], r["url"]) for r in m["observations"]}
assert len(observed) == m["retro"]["imagesInspected"]
print({"referenceRows": len(ids), "sourceIds": len(used), "retroPages": len(retro), "directImageObservations": len(observed), "productionAllowed": 0})
