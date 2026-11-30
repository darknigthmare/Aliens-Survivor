"""v0.74: Documentary source integrity, not media fidelity/rights certification."""
import json
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parents[1]
fr=root/"data/franchise/references"
d=json.loads((fr/"game-frame-evidence-v74.json").read_text())
b=json.loads((fr/"games-castes-weapons-multiref-v68.json").read_text())
v69=json.loads((fr/"games-asset-evidence-v69.json").read_text())
v24=json.loads((fr/"arcade-v24.json").read_text())
cut=json.loads((fr/"global-cancelled-v57.json").read_text())
assert d["schema_version"]==1 and d["version"]=="v0.74"
cor=b["review"]["v74"]
assert cor["correctedGameFamilies"]==8 and cor["correctedTargetRows"]==87
assert b["review"]["sourcePages"]==len(b["sources"])==43
assert b["sources"]["trilogy"]=="https://www.mobygames.com/game/1267/alien-trilogy/"
families={"AVP2","KON90","AVP99","DARK23","ROGUE24","ALIEN3GUN","TRILOGY96","EVOL13"}
assert {x["gameCode"] for x in cor["patches"]}==families
oldfixed=[r for r in b["targets"] if r["gameCode"] in families]
assert len(oldfixed)==87
for r in oldfixed:
    assert r["originalSourceIdsBeforeV74"]
    assert all(x in b["sources"] for x in r["sourceIds"])
    if r["gameCode"]=="KON90":assert "capBoss" not in r["sourceIds"]
    if r["gameCode"]=="TRILOGY96":
        assert "classic" not in r["sourceIds"] and "trilogy" in r["sourceIds"]
    if r["gameCode"]=="AVP99":assert "avp2" not in r["sourceIds"]
    if r["gameCode"]=="DARK23":assert "fte" not in r["sourceIds"]
    if r["gameCode"]=="ROGUE24":assert "isolation" not in r["sourceIds"]
    if r["gameCode"]=="ALIEN3GUN":assert "konami" not in r["sourceIds"]
    if r["gameCode"]=="EVOL13":assert "avp2010gallery" not in r["sourceIds"]
    if r["gameCode"]=="AVP2":assert "primal" not in r["sourceIds"]
src=d["sources"]
assert len(src)==d["review"]["sources"]==29
assert len({x["url"] for x in src.values()})==len(src)
assert all(x["url"].startswith("https://") and not x["exactPixelsInspected"] and x["rights"]=="not_cleared" for x in src.values())
known={r["id"] for group in [b["targets"],v69["records"],v24["records"],cut["records"]] for r in group}
ids=set();groups=Counter()
for r in d["records"]:
    assert r["id"] not in ids,r["id"]
    ids.add(r["id"])
    assert len(r["sourceIds"])>=2 and len(set(r["sourceIds"]))==len(r["sourceIds"])
    assert all(k in src and src[k]["work"]==r["work"] for k in r["sourceIds"])
    assert r["priorId"] is None or r["priorId"] in known,r["priorId"]
    assert r["requiredViews"] and r["separateSprites"] and r["edition"] and r["claim"]
    assert r["independentHosts"]>=1 and r["approvedViews"]==[]
    assert not r["spriteCreated"] and not r["productionAllowed"] and r["rights"]=="not_cleared"
    assert all(x["scope"]=="thumbnail_only" and x["certified"] is False for x in r["inspectedViews"])
    groups[r["work"]]+=1
assert len(ids)==d["review"]["records"]==79 and dict(groups)==d["review"]["byGame"]
assert sum(r["priorId"] is not None for r in d["records"])==d["review"]["linked"]
assert len(d["thumbnailObservations"])==d["review"]["thumbnailsInspected"]==5
assert all(o["certified"] is False and o["method"]=="web_image_query_thumbnail" and o["sourceId"] in src for o in d["thumbnailObservations"])
assert len(d["discrepancies"])==d["review"]["versionDiscrepancies"]==7
assert all(d["review"][x]==0 for x in ("certifiedViews","finalSprites","rightsCleared"))
print(json.dumps({"repaired":len(oldfixed),"newRecords":len(ids),"sources":len(src),"thumbnailObservations":5,"families":dict(groups),"certifiedAssets":0},ensure_ascii=False))
