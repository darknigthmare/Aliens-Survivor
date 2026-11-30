#!/usr/bin/env python3
"""v0.76 documentary/game-version evidence gate and 2D art workorder exports.

WARNING: references are not proof of pixel-level fidelity, approved sprites or rights.
"""
from __future__ import annotations

import csv
import json
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
REFS = ROOT / "data/franchise/references"
DATA = json.loads((REFS / "underreferenced-castes-arms-v76.json").read_text(encoding="utf-8"))
RESEARCH = json.loads((REFS / "weapon-research.json").read_text(encoding="utf-8"))
V75 = json.loads((REFS / "caste-weapon-actionability-v75.json").read_text(encoding="utf-8"))


def audit() -> tuple[dict, list[dict]]:
    assert DATA["schema_version"] == 1 and DATA["version"] == "v0.76"
    assert DATA["asOf"] == "2026-11-30"
    assert len(DATA["sources"]) == 14
    assert len(DATA["dossiers"]) == 65
    assert len({d["id"] for d in DATA["dossiers"]}) == 65
    assert len({s["url"] for s in DATA["sources"].values()}) == 14
    assert len(V75["assetDossiers"]) == 55, "v0.75 must not be overwritten"
    assert len(RESEARCH["records"]) == 129, "retain all historical weapons"

    assert sum(d["kind"] == "bioform" for d in DATA["dossiers"]) == 9
    assert sum(d["kind"] == "weapon" for d in DATA["dossiers"]) == 56
    assert DATA["qualityGate"]["manualPdfPagesVisuallyInspected"] == [9, 15]
    assert all(DATA["qualityGate"][k] == 0 for k in
               ("spriteApproved", "visuallyCertifiedAngles", "rightsCleared"))
    assert DATA["qualityGate"]["noMediaCopied"] is True
    sources = DATA["sources"]
    for key, src in sources.items():
        parsed = urlsplit(src["url"])
        assert parsed.scheme == "https" and parsed.netloc, key
        assert src["viewPixelsApproved"] is False
        assert src["rights"] == "not_cleared" and src["productionAllowed"] is False

    items = []
    for record in DATA["dossiers"]:
        assert record["name"] and record["work"] and record["role"]
        assert record["referenceIds"] and record["requiredViews"] and record["atomicParts"]
        assert set(record["referenceIds"]) <= set(sources)
        assert len(record["referenceIds"]) == len(set(record["referenceIds"]))
        assert record["referenceConfidence"] == "named_specific_work_documentary_only"
        assert record["pixelVisualCompared"] is False
        assert record["viewsApproved"] == []
        assert record["spriteApproved"] is False and record["productionReady"] is False
        assert record["rights"] == "not_cleared"
        assert record["redistributionAuthorized"] is False
        assert len(record["atomicParts"]) >= 3
        work = record["work"]
        if "Kenner" in work:
            assert record["kind"] == "bioform"
            assert "FIGURINE_NOT_FILM_CANON" in record["flags"]
            assert "NECA10" in record["referenceIds"]
        if "Primal Hunt" in work:
            assert "Primal Hunt" in work and "PRIMAL_HUNT_ONLY" in record["flags"] or "NOT_BASE_RETAIL" in record["flags"] or "MULTIPLAYER_PRIMAL_HUNT_ONLY" in record["flags"]
        if "AVP2010" in record["name"] or "Rebellion 2010" in work:
            assert "AVP10_MANUAL" in record["referenceIds"]
        if work.startswith("Aliens: Fireteam Elite"):
            assert "FTE_PATCH" in record["referenceIds"]
            assert "SEQUEL_ASSET_NOT_AUTOMATICALLY_SAME" in record["flags"]
        if "Isolation" in work and record["name"] == "Flamethrower (Sevastopol)":
            assert "DETERS_NOT_KILLS_XENOMORPH" in record["flags"]
        independent = {urlsplit(sources[k]["url"]).netloc.lower().removeprefix("www.")
                       for k in record["referenceIds"]}
        priority = "P1" if len(independent) <= 1 else "P2"
        items.append({
            "id": record["id"], "name": record["name"], "work": work,
            "kind": record["kind"], "role": record["role"],
            "priority": priority,
            "sourcePages": len(record["referenceIds"]),
            "sourceDomains": len(independent),
            "sourceIds": ";".join(record["referenceIds"]),
            "requiredViews": ";".join(record["requiredViews"]),
            "atomicParts": ";".join(record["atomicParts"]),
            "flags": ";".join(record["flags"]),
            "viewsApproved": 0, "spriteApproved": False,
            "productionReady": False, "rightsCleared": False,
        })

    by_id = {r["id"]: r for r in RESEARCH["records"]}
    amended = [r for r in RESEARCH["records"] if r.get("sourceAdditionV76")]
    assert len(amended) == 34, len(amended)
    assert all(r["visualApprovalV76"] is False and
               r["productionReadyV76"] is False for r in amended)
    assert len([r for r in RESEARCH["records"]
                if r.get("sourceEnrichmentVersion") == "v0.75"]) == 11
    for suffix in ("speargun-avp2", "netgun-avp2", "plasma-pistol-avp2"):
        r = by_id[f"proposed-{suffix}"]
        active = {ref["url"] for ref in r["refs"]}
        assert "https://www.avpgalaxy.net/games/avp2/predator-weapons/" in active
        assert "https://www.avpgalaxy.net/games/avp2/marine-weapons/" not in active
        assert len(r["quarantinedWrongSourceV76"]) == 1
        assert r["sourceCorrectionV76"]
    assert by_id["proposed-dv-303-bolt-gun"]["identityGateV76"]
    assert by_id["proposed-armat-m10-auto-pistol"]["identityGateV76"]
    assert all(len({ref["url"] for ref in r["refs"]}) == len(r["refs"])
               for r in amended)
    summary = {
        "version": "v0.76",
        "dossiers": len(items),
        "sourcePages": len(sources),
        "bioform": sum(r["kind"] == "bioform" for r in items),
        "weapons": sum(r["kind"] == "weapon" for r in items),
        "byWork": dict(Counter(r["work"] for r in items)),
        "priority": dict(Counter(r["priority"] for r in items)),
        "researchRecordsEnrichedOrCorrected": len(amended),
        "researchRecordsWithOneRefRemaining": sum(len(r["refs"]) == 1 for r in RESEARCH["records"]),
        "misattributedAVP2PredatorWeaponsCorrected": 3,
        "approvedVisualAngles": 0,
        "approvedSprites": 0,
        "rightsCleared": 0,
        "disclaimer": "Documentary leads and atomic art tasks, not licensed 1:1 assets.",
    }
    return summary, items


def main() -> None:
    summary, rows = audit()
    if "--csv" in sys.argv:
        writer = csv.DictWriter(sys.stdout, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(sorted(rows, key=lambda r: (r["priority"], r["work"], r["name"])))
    elif "--summary" in sys.argv or "--validate" in sys.argv:
        print(json.dumps(summary, ensure_ascii=False, indent=2))
    else:
        print(json.dumps({"summary": summary, "workorders": rows}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
