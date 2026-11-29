import json
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'data'/'production-systems.v1.json'
d=json.loads(p.read_text())
assert d['schema_version']==1 and d['status']=='spec_only'
for name, rows in d['groups'].items():
    assert rows and len({r['id'] for r in rows})==len(rows), name
    assert all(r['status']=='spec_only' and r['provenance']=='candidate_requires_review' for r in rows), name
print('PASS production systems metadata only')
