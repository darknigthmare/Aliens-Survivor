import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
folder=root/'data/franchise/references'
rows=[]
for p in sorted(folder.glob('*.json')):
    if p.name in ('queue.v1.json','consolidated.v1.json'): continue
    d=json.loads(p.read_text())
    if not isinstance(d,dict): continue
    for i,r in enumerate(d.get('records',d.get('dossiers',[]))):
        rows.append(dict(file=p.name,row=i,identity=r.get('name',r.get('id')),work=r.get('work'),status='pending_visual_review',production_allowed=False))
print(json.dumps({'count':len(rows),'records':rows},ensure_ascii=False,indent=2))
