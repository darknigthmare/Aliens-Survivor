"""Check v0.72 documentary links, versions, caption evidence and hard gameplay exclusions.
Passing this validator never approves images, sprites, game fidelity or distribution rights.
"""
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
import json

root=Path(__file__).resolve().parents[1]
dir=root/"data/franchise/references"
doc=json.loads((dir/"games-mobile-psp-evidence-v72.json").read_text(encoding="utf-8"))
v57=json.loads((dir/"global-mobile-v57.json").read_text(encoding="utf-8"))
v25=json.loads((dir/"jaguar-gameboy-v25.json").read_text(encoding="utf-8"))
v39=json.loads((dir/"mobile-avp-v39.json").read_text(encoding="utf-8"))
assert doc["schema_version"]==1 and doc["version"]=="v0.72" and doc["asOf"]=="2026-11-30"
s=doc["sources"]
assert len(s)==doc["review"]["sourcePages"]>=40
assert all(x["url"].startswith("https://") and x["assetPixelsInspected"] is False and x["rights"]=="not_cleared" for x in s.values())
assert len({x["url"] for x in s.values()})==len(s)
assert sum(x["type"]=="screenshot_subject" for x in s.values())==doc["review"]["sourceSpecificScreens"]
known={r["id"] for d in (v57,v25,v39) for r in d["records"]}
assert len(v57["records"])==45 and len(v25["records"])==52 and len(v39["records"])==66
fixed=next(x for x in v57["records"] if x["id"]=="mega-mobile-043")["resolutionV72"]
assert fixed["status"]=="resolved_for_2007_Superscape_version" and fixed["visualCertification"] is False
assert len(fixed["evidenceSourceUrls"])>=3
seen=set();cnt=Counter()
for r in doc["records"]:
    assert r["id"] not in seen,r["id"]
    seen.add(r["id"])
    assert r["sourceIds"] and len(set(r["sourceIds"]))==len(r["sourceIds"])
    assert all(k in s for k in r["sourceIds"])
    assert r["existingId"] is None or r["existingId"] in known
    assert not r["approvedViews"] and not r["sourceImagesInspected"]
    assert r["productionAllowed"] is False and r["rights"]=="not_cleared"
    assert r["spriteStatus"]=="not_produced" and r["liveAnimationStatus"]=="not_verified"
    assert r["requiredViews"] and r["captionOrTextClaim"]
    assert r["visibility"] and r["edition"]
    if r["locationInVideo"]:
        loc=r["locationInVideo"]
        assert loc["sourceId"] in r["sourceIds"] and loc["provenance"]=="description_only"
        t=loc["timestamp"].split(":")
        assert len(t) in (2,3) and all(v.isdigit() for v in t)
    cnt[r["game"]]+=1
assert len(seen)==doc["review"]["records"]>=120
assert len(cnt)==doc["review"]["gameFamilies"]==9
assert doc["review"]["byGame"]==dict(cnt)
assert sum(r["existingId"] is not None for r in doc["records"])==doc["review"]["linkedLegacyIds"]
def seconds(time):
    a=list(map(int,time.split(":")))
    return a[-1]+60*a[-2]+(3600*a[-3] if len(a)==3 else 0)
stages=doc["missionsPSP"]
assert len(stages)==doc["review"]["pspStages"]==15
assert all(v["number"]==i+1 and v["chapterSourceId"]=="pspChapters" and v["frameInspected"] is False for i,v in enumerate(stages))
assert all(a["chapterTime"]==b["locationInVideo"]["timestamp"] for a in stages for b in doc["records"] if b["game"]=="PSP07" and b["kind"]=="stage" and a["name"]==b["name"])
assert [seconds(s["chapterTime"]) for s in stages]==sorted(seconds(s["chapterTime"]) for s in stages)
excluded=doc["exclusions"]
assert len(excluded)==doc["review"]["excludedPSPSpecies"]==4
assert all(x["game"]=="PSP07" and x["status"]=="not_retail_gameplay_enemy" and x["sourceIds"] and x["certifiedPixels"] is False for x in excluded)
assert len(doc["conflicts"])==doc["review"]["knownConflicts"]>=4
assert len(doc["observations"])==doc["review"]["partialThumbnailObservations"]
assert all(x["certifiedView"] is False and x["rights"]=="not_cleared" for x in doc["observations"])
assert all(doc["review"][key]==0 for key in ("assetImagesCertified","productionReady","rightsCleared","distinctNewSpeciesCertified"))
assert any(x["game"]=="AVPRM07" and "asynchronous" in x["captionOrTextClaim"].lower() for x in doc["records"])
assert any(x["game"]=="AVP2PC01" and "ALICE" in x["name"] for x in doc["records"])
assert any(x["game"]=="AVP2PC01" and "Weyland-Yutani Exosuit" in x["name"] for x in doc["records"])
print(json.dumps({"records":len(seen),"games":len(cnt),"sourcePages":len(s),"screens":doc["review"]["sourceSpecificScreens"],"stages":len(stages),"excludedPSP":len(excluded),"productionReady":0,"counts":dict(cnt)},ensure_ascii=False))
