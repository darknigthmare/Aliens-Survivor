"""Read-only inventory across all franchise JSON, not an image certifier."""
import json
from collections import Counter
from pathlib import Path
root = Path(__file__).resolve().parents[1]
folder = root / "data/franchise"
excluded = {"sources", "issues", "blocked", "observations", "coverage", "verifiedViews", "required", "statuses"}
rows, files, skipped = [], [], []
for path in sorted(folder.rglob("*.json")):
    if path.name in {"consolidated.v1.json", "queue.v1.json"}:
        continue
    obj = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(obj, dict):
        skipped.append({"file": str(path.relative_to(root)), "reason": "non-object root"})
        continue
    filename = str(path.relative_to(root))
    count = 0
    arrays = {}
    sources = obj.get("sources", {})
    if isinstance(sources, list):
        sources = {s.get("id"): s.get("url") for s in sources if isinstance(s, dict)}
    if not isinstance(sources, dict):
        sources = {}
    for key, value in obj.items():
        if not isinstance(value, list):
            continue
        arrays[key] = len(value)
        if key in excluded:
            continue
        for i, item in enumerate(value):
            if not isinstance(item, dict):
                continue
            identity = item.get("name") or item.get("title") or item.get("identity") or item.get("id") or item.get("url")
            if not identity:
                continue
            refs = []
            for ref in item.get("sourceIds", item.get("refs", [])) or []:
                if isinstance(ref, dict):
                    ref = ref.get("url")
                elif isinstance(ref, str):
                    ref = sources.get(ref, ref)
                if isinstance(ref, dict):
                    ref = ref.get("url")
                if isinstance(ref, str) and ref.startswith("https://"):
                    refs.append(ref)
            for key2 in ("url", "sourceUrl", "source"):
                for candidate in (item.get(key2), obj.get(key2)):
                    if isinstance(candidate, str) and candidate.startswith("https://"):
                        refs.append(candidate)
            observations = item.get("observedViews", [])
            rows.append({"file": filename, "array": key, "row": i, "id": item.get("id"), "identity": identity,
                         "work": item.get("work"), "urls": sorted(set(refs)),
                         "reportedVisualStatus": item.get("visualStatus", item.get("status")),
                         "observedViews": observations if isinstance(observations, list) else [],
                         "productionAllowed": False})
            count += 1
    files.append({"file": filename, "arrays": arrays, "queued": count})
out = {"scope": "All franchise JSON files; top-level object arrays with identifiers. Not a count of unique identities or all nested assets.",
       "files": files, "skipped": skipped, "rowCount": len(rows), "rowsWithUrls": sum(bool(r["urls"]) for r in rows),
       "reportedObservationCount": sum(len(r["observedViews"]) for r in rows), "productionAllowedCount": 0,
       "byArray": dict(Counter(r["array"] for r in rows)), "rows": rows}
print(json.dumps(out, ensure_ascii=False, indent=2))
