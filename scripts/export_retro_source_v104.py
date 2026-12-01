#!/usr/bin/env python3
"""Export 34 reference pointers (22 CPS2, 12 GX875), NOT image files nor additional gameplay tasks."""
import csv, json, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
P=ROOT/"data/franchise/references"

def rows():
    c=json.loads((P/"capcom-cps2-named-sheets-v104.json").read_text())
    k=json.loads((P/"konami-gx875-regional-sprite-matrix-v104.json").read_text())
    for x in c["rows"]:
        yield {"id":x["id"],"medium":"Capcom CPS2 1994","subject":x["name"],
            "source":x["sourceUrl"],"edition":x["editionExact"],"identity":x["entityRole"],
            "atomicParts":"|".join(x["atomicPartsToCheck"]),"status":"THIRD_PARTY_SOURCE_ONLY",
            "productionAllowed":False,"licensedAssetCopied":False}
    for x in k["records"]:
        yield {"id":x["id"],"medium":"Konami GX875 1990","subject":x["name"],
            "source":k["sourceSet"]["faq"]["url"],"edition":"US_WORLD_VS_JAPAN",
            "identity":x["variantAxis"],"atomicParts":"|".join(x["atomicComponentsToVerify"]),
            "status":"REGIONAL_WALKTHROUGH_NEEDS_ROM_FRAMES",
            "productionAllowed":False,"licensedAssetCopied":False}

if __name__=="__main__":
    r=list(rows())
    assert len(r)==34
    if "--summary" in sys.argv:
        print(json.dumps({"version":"v1.04","sourceQARecords":34,
            "namedCPS2Sheets":22,"KonamiRegionRecords":12,
            "approvedSprites":0,"newProductionWorkOrders":0},ensure_ascii=False,indent=2))
    elif "--csv" in sys.argv:
        w=csv.DictWriter(sys.stdout,fieldnames=list(r[0]))
        w.writeheader();w.writerows(r)
    else:
        print(json.dumps(r,ensure_ascii=False,indent=2))
