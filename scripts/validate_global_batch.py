import json
from pathlib import Path
root = Path(__file__).resolve().parents[1] / "data/franchise"
manifest = json.loads((root / "global-coverage-v57.json").read_text())
seen = set()
observations = {}
counts = {}
for section, expected in manifest["sectionCounts"].items():
    doc = json.loads((root / "references" / f"global-{section}-v57.json").read_text())
    assert len(doc["records"]) == expected, section
    counts[section] = len(doc["records"])
    for record in doc["records"]:
        assert record["id"] not in seen, record["id"]
        seen.add(record["id"])
        assert record["sourceIds"] and all(doc["sources"][r].startswith("https://") for r in record["sourceIds"])
        assert record["productionAllowed"] is False and record["rights"] == "not_cleared"
        assert record["verifiedViews"] == []
        for view in record.get("observedViews", []):
            assert record["evidenceStatus"] == "direct_image_inspected"
            assert view["url"].startswith("https://") and view["observations"] and view["angle"]
            observations[(record["id"], view["url"])] = view
assert sum(counts.values()) == manifest["totalNewReferenceRows"]
assert all(not row["complete"] for row in manifest["coverage"])
evidence = json.loads((root / "global-visual-evidence-v57.json").read_text())
assert set(observations) == {(v["recordId"], v["url"]) for v in evidence["observations"]}
assert all(v["productionAllowed"] is False for v in evidence["observations"])
print({"sections": len(counts), "referenceRows": len(seen), "observedViews": len(observations), "productionAllowed": 0})
