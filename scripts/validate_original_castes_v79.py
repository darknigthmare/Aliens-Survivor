#!/usr/bin/env python3
"""Check published alien_base v0.79 original-caste research mirror. Documentary only."""
import hashlib
import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
path=root/"data/franchise/references/original-caste-variant-gap-v79.json"
content=path.read_bytes()
sha=hashlib.sha1(b"blob "+str(len(content)).encode()+b"\0"+content).hexdigest()
assert sha=="b00cc74245a7d688f5ef1e3ff7ff29cef45ed1c3",sha
d=json.loads(content)
assert d["version"]=="v0.79" and len(d["mediaOriginals"])==37
assert len(d["kestrelOriginalRoles"])==20
expected={"Aliens: Armageddon arcade":9,"Alien vs Predator Capcom CPS2 1994":6,
 "Aliens Konami arcade 1990":4,"Aliens vs Predator: Extinction PS2/Xbox 2003":3,
 "AVP: Evolution 2013 mobile":1,"Aliens: Infestation Nintendo DS 2011":2,
 "Alien vs Predator SNES 1993":3,"Kenner/Hasbro Aliens toy line 1992–1998":9}
assert all(sum(r["work"]==group for r in d["mediaOriginals"])==n for group,n in expected.items())
assert len({r["id"] for r in d["mediaOriginals"]})==37
assert len({r["id"] for r in d["kestrelOriginalRoles"]})==20
assert all(r["rights"]=="not_cleared" and not r["productionReady"]
  and not r["gameplayImplemented"] and not r["approvedVisualViews"] for r in d["mediaOriginals"])
assert all(r["status"]=="existing_original_gameplay_role_NOT_distinct_biological_caste"
  and not r["distinctSpeciesEvidence"] for r in d["kestrelOriginalRoles"])
assert d["summary"]["kestrelTrueDistinctNewCasteDefinitionsConfirmed"]==0
print(json.dumps({"ok":True,"mediaVariants":37,"kestrelGameRoles":20,"newCanonicalCastes":0,
 "sourceGitBlob":sha,"spritesApproved":0},ensure_ascii=False))
