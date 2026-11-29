"""Trace every film caste/weapon and legacy row; URLs do not certify images."""
import json
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parents[1]
fr=root/"data/franchise/references"
v67=json.loads((fr/"caste-weapon-multiref-v67.json").read_text())
v66=json.loads((fr/"films-multireference-v66.json").read_text())
bio=json.loads((fr/"bioforms.json").read_text())
ars=json.loads((fr/"arsenal-master.json").read_text())
res=json.loads((fr/"weapon-research.json").read_text())
weapons=json.loads((root/"data/weapons.json").read_text())
assert v67["schema_version"]==1 and v67["version"]=="v0.67"
focus={r["id"]:r for r in v66["records"] if r["kind"] in ("creature","weapon","prop")}
rows=v67["filmTargets"]
assert len(v66["records"])==v67["baseline"]["filmRecordsTotal"]==129
assert len(rows)==v67["baseline"]["filmTargetRecords"]==len(focus)
assert {r["id"] for r in rows}==set(focus)
sources=v67["sourceLibrary"]
assert all(s["url"].startswith("https://") and s["individualImageVerified"] is False and s["licenseRights"]=="unverified" for s in sources.values())
assert len({s["url"] for s in sources.values()})==len(sources)
observed=0
for r in rows:
    old=focus[r["id"]]
    assert r["continuity"]==old["continuity"] and r["name"]==old["name"] and r["kind"]==old["kind"]
    assert len(r["referenceLeads"])==len(set(r["referenceLeads"]))
    assert all(k in sources for k in r["referenceLeads"])
    assert r["priorGeneralPages"]==len(old["sourceIds"])
    assert r["hostCountAfter"]>=r["priorDomains"]
    assert r["productionReady"] is False and r["verifiedViews"]==r["finalSprites"]==r["verifiedFilmFrames"]==0
    assert r["evidenceGapCodes"] and "no_multi_view_approved" in r["evidenceGapCodes"]
    observed+=bool(r["referenceLeads"])
assert observed==v67["review"]["subjectSpecificEnrichments"]
assert len(rows)-observed==v67["review"]["stillMissingSubjectSpecific"]
legacy=v67["legacyNeedsAudit"]
expected={"bioforms":bio["records"],"arsenal-master":ars["records"],"weapon-research":res["records"],"game-weapons":weapons["weapons"]}
assert len(legacy)==sum(len(v) for v in expected.values())==367
for k,data in expected.items():
    prior={r["id"]:r for r in data}
    current=[r for r in legacy if r["origin"]==k]
    assert len(current)==len(prior)
    assert {r["id"] for r in current}==set(prior)
    assert all(r["exactViewCount"]==0 and r["filmMatchCertified"] is False and r["status"]=="unverified_source_to_asset_identity" for r in current)
candidates=v67["filmWeaponCandidates"]
assert len(candidates)==v67["review"]["newFilmWeaponOrProductionVariants"]==34
assert len({r["id"] for r in candidates})==len(candidates)
assert all(r["sourceIds"] and all(k in sources for k in r["sourceIds"]) for r in candidates)
assert all(not r["productionReady"] and r["verifiedViews"]==0 and r["rights"]=="not_cleared" for r in candidates)
assert all(v67["review"][key]==0 for key in ("certifiedViews","screenToPropMatchesCompleted","rightsCleared","finalSprites"))
assert sum(v["filmTargets"] for v in v67["review"]["byFilm"].values())==len(rows)
assert sum(v["newWeaponTargets"] for v in v67["review"]["byFilm"].values())==len(candidates)
print({"filmCastesWeaponsProps":len(rows),"withNewSources":observed,"stillUnderReferenced":len(rows)-observed,"legacyUnverified":len(legacy),"weaponCandidates":len(candidates),"webSourcePages":len(sources)})
