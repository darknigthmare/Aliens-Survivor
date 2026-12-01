#!/usr/bin/env python3
"""Verify canonical Alien_base v103 214-source research rollup, not an asset delivery proof."""
import hashlib
import json
from collections import Counter
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references/fandom-214-evidence-rollup-v103.json"
SHA="f9428a22d6ff6cdb19ffc5e06802a40a9c028603"

def blob(b):
    return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\x00"+b).hexdigest()

def validate():
    raw=P.read_bytes()
    assert blob(raw)==SHA, ("alien_base rollup SHA drift",blob(raw))
    d=json.loads(raw)
    orig=json.loads((ROOT/"data/franchise/references/fandom-audit-triage-v92.json").read_bytes())
    original={x["id"]:x for x in orig["targets"]}
    rows={x["id"]:x for x in d["rows"]}
    assert d["version"]=="v1.03" and len(original)==len(rows)==214
    assert set(original)==set(rows)
    assert all(original[id_]["name"]==x["name"] and original[id_]["priority"]==x["originalPriority"] for id_,x in rows.items())
    buckets=Counter(x["originalPriority"] for x in rows.values())
    assert buckets=={"P0_CONFIRM_ID_AND_MEDIA":11,"P1_MULTIREF_PARTS":26,"P2_VERIFY_WIKI_ORIGIN":128,"P3_NO_DUPLICATE":49}
    source_counts=dict(Counter(x["sourceResearchTier"] for x in rows.values()))
    assert source_counts==d["evidenceTierCounts"]
    assert sorted(source_counts.values())==sorted([11,26,21,11,25,11,34,26,49])
    assert len(source_counts)==9
    for id_,row in rows.items():
        assert row["researchManifest"].startswith("data/research/aliens-survivor/2026-11-30/")
        assert len(row["visualPartsToConfirm"])>=1
        assert row["oldQaStagesRetained"]==original[id_]["qaStages"]
        assert len(row["oldQaStagesRetained"])==6
        assert not row["originalGameOrPublicationFrameApproved"]
        assert not row["licensedVisualAssetsApproved"]
        assert not row["gameplayInSurvivorImplemented"]
        assert not row["newOfficialXenoCaste"] and not row["rightsCleared"]
        assert row["requiresExactMediaAndVisualQa"]
        if row["originalPriority"]=="P3_NO_DUPLICATE":
            assert row["sourceResearchTier"]=="P3_NO_NEW_ENTITY_DUPLICATE_GUARD"
    c=d["counts"]
    assert c["originalCommunityNames"]==214 and c["P0"]==11 and c["P1"]==26
    assert c["P2"]==128 and c["P3"]==49 and c["p2WorkOrEditionAttributionTotal"]==128
    assert c["existingV92QaTasksReferenced"]==1284 and c["additionalHistoricalQaStages"]==0
    assert all(c[k]==0 for k in ("p2VisualModelsCertified","approvedSprites","implementedEnemies","newOfficialCastes","rightsCleared"))
    assert all(d["releaseGuards"].values())
    return {"ok":True,"version":"v1.03","candidates":214,"P0":11,"P1":26,"P2":128,"P3":49,"oldQA":1284,"approvedSprites":0,"GitBlob":SHA}

if __name__=="__main__":
    print(json.dumps(validate(),ensure_ascii=False,indent=2))
