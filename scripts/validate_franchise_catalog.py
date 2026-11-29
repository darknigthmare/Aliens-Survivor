import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def load(path): return json.loads((root/path).read_text())
i=load('data/franchise/base/index.v1.json')
assert len(i['files'])==27
total=0
for f in i['files']:
    d=load(f['path']); rows=d['records']
    assert d['revision']==i['revision'] and len(rows)==f['count']==d['count']
    assert len({(r.get('sourceGroup',''),r['id']) for r in rows})==len(rows)
    assert all(r['id'] and r['name'] and r['status']=='catalogued_not_implemented' for r in rows)
    total+=len(rows)
assert total==i['totalRows']==3419
c=load('data/franchise/base/central.json')['records']; assert len(c)==652
x=load('data/franchise/external-research.v1.json')
for rows in (x['works'],x['records']):
    assert len({r['id'] for r in rows})==len(rows)
    assert all(r['source'] in x['sources'] and r['status']=='catalogued_not_implemented' for r in rows)
assert len(x['works'])==233 and len(x['records'])==320
assert all(r['admission']=='research_only_no_spawn' and r['visualStatus']=='unverified' for r in x['records'])
print(f'PASS: {total} documentary source rows; {len(x["works"])} work leads; {len(x["records"])} research leads; no runtime claims')
