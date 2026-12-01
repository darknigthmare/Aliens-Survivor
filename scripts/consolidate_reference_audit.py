import json, re
from pathlib import Path
from collections import defaultdict
root=Path(__file__).resolve().parents[1]
folder=root/'data/franchise/references'
def norm(s): return re.sub(r'[^a-z0-9]+',' ',str(s).lower()).strip()
groups=defaultdict(list); urls=set(); issues=defaultdict(list); unresolved=[]
for p in sorted(folder.glob('*.json')):
    if p.name in ('queue.v1.json','consolidated.v1.json'): continue
    d=json.loads(p.read_text())
    # Editorial evidence comes in multiple historic registries: sources,
    # sourceIndex, sourceSet (Konami v104) and evidenceSources (bosses v105).
    # All aliases must resolve to an explicit HTTPS URL in that same file.
    lookup={}
    for source_family in ('sources','sourceIndex','sourceSet','evidenceSources'):
        source_items=d.get(source_family) or {}
        if isinstance(source_items,dict):
            lookup.update(source_items)
        elif isinstance(source_items,list):
            for item in source_items:
                if isinstance(item,dict) and item.get('id') and item.get('url'):
                    lookup[item['id']]=item['url']
    for r in d.get('records',d.get('dossiers',[])):
        name=r.get('name') or r.get('id')
        work=r.get('work')
        # Unknown work is source-scoped, never merged by name alone.
        key=(norm(work) if work else p.stem,norm(name))
        refs=[]
        for ref in r.get('sourceIds',r.get('refs',[])):
            # Support inline references only when they are explicit HTTPS URLs;
            # never transform unknown IDs into guessed or default sources.
            if isinstance(ref,dict): u=ref.get('url')
            elif isinstance(ref,str) and ref.startswith('https://'): u=ref
            else: u=lookup.get(ref)
            # Newer evidence registries use source IDs whose metadata includes a URL.
            # Resolve that URL, but never silently approve unknown aliases or non-HTTPS links.
            if isinstance(u,dict): u=u.get('url')
            if isinstance(u,str) and u.startswith('https://'): refs.append(u); urls.add(u)
            else: unresolved.append({'file':p.name,'id':r.get('id'),'reference':ref})
        groups[key].append({'file':p.name,'id':r.get('id'),'name':name,'work':work,'urls':sorted(set(refs))})
    for r in d.get('issues',[]):
        issues[(norm(r['title']),r['number'])].append(p.name)
out={'policy':'exact normalized work/name grouping only; no semantic identity merge; no visual certification','sourceRows':sum(map(len,groups.values())),'groups':len(groups),'uniqueUrls':len(urls),'issueKeys':len(issues),'unresolvedReferences':unresolved,'records':[{'key':list(k),'members':v,'urls':sorted({u for r in v for u in r['urls']}),'verifiedViews':[]} for k,v in sorted(groups.items())],'issues':[{'titleKey':k[0],'number':k[1],'files':v} for k,v in sorted(issues.items())]}
print(json.dumps(out,ensure_ascii=False,indent=2))
