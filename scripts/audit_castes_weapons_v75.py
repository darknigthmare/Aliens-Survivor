"""A reproducible all-register reference gap queue. DOCUMENTARY ONLY.
Nothing here certifies 1:1 visuals, user rights, licensing, or assets.
"""
from pathlib import Path
from collections import Counter
from urllib.parse import urlsplit
import json,csv,sys

ROOT=Path(__file__).resolve().parents[1]
SPECS=[
 ("bioforms","data/franchise/references/bioforms.json","records","bioform"),
 ("arsenal","data/franchise/references/arsenal-master.json","records","weapon"),
 ("weapons-research","data/franchise/references/weapon-research.json","records","weapon_candidate"),
 ("prototype-weapons","data/weapons.json","weapons","prototype_weapon"),
 ("films-v66","data/franchise/references/films-multireference-v66.json","records","film_object"),
 ("games-v68","data/franchise/references/games-castes-weapons-multiref-v68.json","targets","game_object"),
 ("games-v69","data/franchise/references/games-asset-evidence-v69.json","records","game_object"),
 ("games-v70","data/franchise/references/games-release-assets-v70.json","records","game_object"),
 ("games-v71","data/franchise/references/games-specific-audit-v71.json","records","game_object"),
 ("games-v72","data/franchise/references/games-mobile-psp-evidence-v72.json","records","game_object"),
 ("games-v73","data/franchise/references/game-classic-platforms-v73.json","records","game_object"),
 ("games-v74","data/franchise/references/game-frame-evidence-v74.json","records","game_object")
]
FOCUS={"bioform","weapon","weapon_candidate","prototype_weapon","creature","enemy","boss","skin","cosmetic","class",
       "attack","effect","fx","deployable","gear","projectile","prop","weapon_component","filming_mechanism"}
PHOTO_SUFFIX=(".jpg",".jpeg",".png",".webp",".gif")
def url_of(value):
    if isinstance(value,str):return value
    if isinstance(value,dict):return value.get("url") or value.get("uri")
    return None
def doc_sources(doc,record):
    urls=[]
    rows=record.get("refs") or []
    for row in rows:
        url=url_of(row)
        if isinstance(url,str) and url.startswith("https://"):urls.append(url)
    lookup=doc.get("sources",{})
    if isinstance(lookup,list):
        lookup={x["id"]:x for x in lookup if isinstance(x,dict) and "id" in x}
    for key in record.get("sourceIds",record.get("referenceIds",[])):
        val=lookup.get(key)
        url=url_of(val)
        if isinstance(url,str) and url.startswith("https://"):urls.append(url)
    return sorted(set(urls))
def is_self_art(url):
    p=urlsplit(url)
    return p.netloc.lower().removeprefix("www.")=="github.com" and "darknigthmare/" in p.path.lower()
def domain(url):
    return urlsplit(url).netloc.lower().removeprefix("www.")
def approved_views(row):
    parts=(row.get("verifiedViews"),row.get("approvedViews"),row.get("referenceViewsVerified"))
    return sum(len(x) for x in parts if isinstance(x,list))
def make_rows():
    out=[]
    for label,path,collection,default in SPECS:
        doc=json.loads((ROOT/path).read_text(encoding="utf-8"))
        data=doc[collection]
        assert isinstance(data,list),(label,path)
        for idx,row in enumerate(data):
            unique=doc_sources(doc,row)
            external=[u for u in unique if not is_self_art(u)]
            hosts={domain(u) for u in external}
            image_leads=[u for u in external if urlsplit(u).path.lower().endswith(PHOTO_SUFFIX)]
            kind=row.get("kind") or default
            flags=[]
            if not external:flags.append("NO_EXTERNAL_REFERENCE")
            elif len(external)==1:flags.append("ONE_EXTERNAL_PAGE_ONLY")
            if len(external)>=2 and len(hosts)==1:flags.append("ONE_INDEPENDENT_DOMAIN")
            if not image_leads:flags.append("NO_DIRECT_IMAGE_URL")
            if any(is_self_art(u) for u in unique):flags.append("PROJECT_ADAPTATION_NOT_FRANCHISE_PROOF")
            if label in ("arsenal","weapons-research") and row.get("identityConflictV75"):
                flags.append("SOURCE_IDENTITY_CONFLICT")
            if label=="bioforms" and row.get("id","").startswith("kenner-"):
                flags.append("TOY_NOT_MOVIE_OR_GAME_MESH")
            if label=="games-v70" and row.get("game")=="AFE226":
                flags.append("SEQUEL_MODEL_REQUIRES_DISTINCT_VERSION")
            if approved_views(row)==0:flags.append("NO_APPROVED_MULTIVIEW")
            if not external:priority="P0"
            elif len(external)==1 or len(hosts)==1:priority="P1"
            else:priority="P2"
            records={
              "registry":label,"registryPath":path,"row":idx,
              "id":row.get("id") or "row-"+str(idx),"name":row.get("name",row.get("title","Unknown")),
              "kind":kind,"work":row.get("work") or row.get("game") or row.get("gameCode") or row.get("continuity") or "",
              "sourceUrls":len(unique),"externalSourcePages":len(external),"independentDomains":len(hosts),
              "directImageUrlLeads":len(image_leads),"approvedViews":approved_views(row),
              "priority":priority,"focus":kind in FOCUS or default in ("bioform","weapon","weapon_candidate","prototype_weapon"),
              "sourceUrl":external[0] if external else "",
              "gaps":",".join(flags),"productionReady":False
            }
            out.append(records)
    return out
def stats(rows):
    return {
      "auditRecords":len(rows),
      "registries":{k:sum(r["registry"]==k for r in rows) for k,_,_,_ in SPECS},
      "priority":dict(Counter(r["priority"] for r in rows)),
      "coverageBands":dict(Counter("NO_EXTERNAL" if r["externalSourcePages"]==0 else
        "ONE_EXTERNAL" if r["externalSourcePages"]==1 else
        "ONE_DOMAIN" if r["independentDomains"]==1 else "MULTI_DOMAIN" for r in rows)),
      "focusRecords":sum(r["focus"] for r in rows),
      "approvedViewCount":sum(r["approvedViews"] for r in rows),
      "productionReady":0,
      "caveat":"Rows overlap between franchise catalogs; these are source obligations, not unique biological castes, models, or cleared rights."
    }
def main():
    rows=make_rows();s=stats(rows)
    assert len(SPECS)==12 and s["auditRecords"]>=1300,s
    assert s["registries"]["bioforms"]==26
    assert s["registries"]["arsenal"]==200
    assert s["registries"]["weapons-research"]==129
    assert s["registries"]["prototype-weapons"]==12
    assert all(r["sourceUrls"]>=r["externalSourcePages"] for r in rows)
    assert sum(s["priority"].values())==len(rows)
    assert len({(r["registry"],r["id"]) for r in rows})==len(rows),"Duplicate row identity in same registry"
    b=[r for r in rows if r["registry"]=="bioforms"]
    assert all(r["sourceUrls"]>=2 for r in b),"Zero-ref bioforms regressed"
    m=[r for r in rows if r["registry"]=="arsenal"]
    assert any("SOURCE_IDENTITY_CONFLICT" in r["gaps"] for r in m)
    if "--validate" in sys.argv:
        print(json.dumps(s,ensure_ascii=False,sort_keys=True))
    elif "--summary" in sys.argv:
        print(json.dumps(s,ensure_ascii=False,indent=2))
    elif "--csv" in sys.argv:
        w=csv.DictWriter(sys.stdout,fieldnames=list(rows[0]))
        w.writeheader();w.writerows(sorted(rows,key=lambda r:(r["priority"],r["registry"],r["name"],r["id"])))
    else:
        print(json.dumps({"summary":s,"workorders":sorted(rows,key=lambda r:(r["priority"],r["registry"],r["name"],r["id"]))},ensure_ascii=False,indent=2))
if __name__=="__main__":main()
