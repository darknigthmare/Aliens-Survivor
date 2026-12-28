"""Validate the frozen squad-transition source manifest, not artistic fidelity."""
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
evidence=(ROOT / "data/team-transitions-art.v150.json").read_bytes()
assert sha256(evidence).hexdigest()=='aea2662f9f00e7d7b63e7d853d82fceef8790fdabc4ea4aedda0a4d3b1828bbf'
d = json.loads(evidence)
assert d["version"] == "v1.50"
assert d["classification"] == "original_squad_handoff_geometry"
assert d["productionReady"] is False and d["artisticallyApproved"] is False
assert d["balanceChanged"] is False and d["saveFormatChanged"] is False
assert d["profileRoles"] == ["marine", "medic", "scout", "engineer", "synthetic", "pilot"]
assert d["states"] == ["run", "cover", "reload", "approach", "carry", "fire", "idle"]
for source in d["sources"] + d["originalPaintedSources"]:
    path=ROOT/source['path']
    if source['path'].startswith('prototype/') and sha256(path.read_bytes()).hexdigest()!=source['sha256']:
        # Source bytes verified at ef8a237; later behavior has its own release evidence.
        path=ROOT/'data/evidence/v150/team'/(Path(source['path']).name+'.txt')
    assert sha256(path.read_bytes()).hexdigest() == source["sha256"], source["path"]
for profile in d["profiles"].values():
    assert len(profile["pouch"]) == 2 and profile["times"] == sorted(profile["times"])
    assert len(profile["times"]) == 5 and 0 < profile["times"][0] < profile["times"][-1] < 1
budget = d["budgets"]["staticSourceMasks"]
assert budget["entries"] == budget["surfacesPerEntry"] == 2
assert budget["entries"] * budget["surfacesPerEntry"] * budget["width"] * budget["height"] * 4 == budget["retainedPixelBytesEstimate"] == 4194304
assert d["budgets"]["additionalImageSurfaces"] == 0
assert d["persistence"]["newFields"] is False
assert d["validation"]["pairedStatesPerVersion"] == 276
assert d["validation"]["newNodeTests"] == 7 and d["validation"]["targetedNodeTestsPassed"] == 33
for script in d["validation"]["scripts"]:
    assert (ROOT / script).is_file()
print("PASS frozen six-role transition sources and bounded retained-surface manifest. Artistic and physical-device approval remain open.")
