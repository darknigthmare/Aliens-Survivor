#!/usr/bin/env python3
"""Validate additive V160 art, source provenance and the inspection-only refusal."""
from hashlib import sha256
import json
import math
from pathlib import Path
from struct import unpack
from build_individual_sprite_registry_v160 import ROOT,MANIFEST,TARGET,RECONCILIATION,HISTORICAL_MANIFESTS,historical_entries,compile_addendum,reconciliation
from validate_individual_sprites_v154 import historical_blocked_subjects

BASE='b93dbd9f7e49abf146c93a63105d04ebdcce7fdd'
HISTORY_HASH='eefd078ede0f5019e4f6c08e5b789fa43f32524e066e7e9347ac8bfd142b25b6'
PANTHER='fr_panther_neca_2022'
RHINO='fr_rhino_neca_2020'
COLONIAL='fr_colonial_agent'
DEFERRED={'fr_joe_hazard','fr_dd_cultist','fr_lethe_cultist','fr_lethe_cult_gunner'}
def load(path):return json.loads((ROOT/path).read_text())
def digest(path):return sha256((ROOT/path).read_bytes()).hexdigest()

def validate():
    m=load(MANIFEST.relative_to(ROOT));j=load(m['generationJournal'])
    assert m['version']==j['version']==160 and m['baseCommit']==j['baseCommit']==BASE
    assert m['historicalManifests']==list(HISTORICAL_MANIFESTS)
    pins=m['historicalSha256'];assert len(pins)==70
    assert sha256(json.dumps(pins,sort_keys=True).encode()).hexdigest()==HISTORY_HASH
    for path,expected in pins.items():assert digest(path)==expected,f'Historical file changed: {path}'
    old={e['id']:e for e in historical_entries()};assert len(old)==211
    entries={e['id']:e for e in m['entries']}
    assert len(entries)==len(m['entries'])==4 and not set(entries)&set(old)
    assert set(entries)=={PANTHER,RHINO,RHINO+'__three_quarter_east',COLONIAL+'__three_quarter_east'}
    assert len(m['plannedExports'])==9
    blocked_before=historical_blocked_subjects()
    for version in range(154,160):
        blocked_before.update(a['subjectId'] for a in load(f'data/generation-individual-sprites-v{version}.json')['attempts'] if a.get('outcome')=='blocked')
    assert len(blocked_before)==58 and not (set(m['subjects'])|DEFERRED)&blocked_before
    central=m['centralRefusalSnapshot'];assert digest(central['path'])==central['sha256']
    central_keys={(r['category'],r['subject'],r['workOrVariant']) for r in load(central['path'])['subjects']}
    assert len(central_keys)==15 and all(tuple(s['centralIdentity']) not in central_keys for s in m['subjects'].values())
    assert m['centralRefusalRechecked']['commit']==central['commit'] and m['centralRefusalRechecked']['changedSinceSnapshot'] is False
    refs={r['filename']:r for r in j['referenceCatalog']['images']};assert len(refs)==7
    for r in refs.values():assert r['inspected'] and r['url'].startswith('https://') and r['bytes']>0 and len(r['sha256'])==64
    history=j['referenceCatalog']['historicalComparisons'];assert len(history)==1
    source=history[0];assert source['sourceWork']=='ORI' and source['sourceCommit']==BASE
    assert source['sha256']==pins[source['path']] and source['isPhotographicReference'] is False
    attempts={};outputs={};blocked=[]
    for a in j['attempts']:
        assert a['attemptId'] not in attempts and a['targetId'] in {p['id'] for p in m['plannedExports']}
        assert a['subjectId'] not in blocked_before
        assert a['tool']=='image_gen.imagegen' and a['transparentBackground'] is True
        assert a['prompt'].strip() and 1<=len(a['referencedImages'])<=5
        for r in a['referencedImages']:
            assert r['inspectedBeforeGeneration'] is True
            if r['kind']=='reference':assert r['file'] in refs and r['sha256']==refs[r['file']]['sha256']
            else:assert r['kind']=='historical_generated_view' and r['sha256']==pins[r['path']] and r['sourceCommit']==BASE and r['sourceWork']=='ORI'
        attempts[a['attemptId']]=a
        if a['outcome']=='blocked':
            assert a['subjectId']==PANTHER and a['output'] is None
            assert a['failure']['code']=='moderation_blocked' and a['failure']['moderationStage']=='output'
            assert a['failure']['requestId']=='c1a2cf29-d7fd-47ea-a0fe-3b6062250263'
            blocked.append(a);continue
        assert a['outcome']=='generated' and a['targetId'] in entries
        out=a['output'];assert Path(out['originalFile']).name==out['originalFile'] and out['originalFile'] not in outputs
        assert out['disposition'] in ('selected_review_pending','selected_inspection_only')
        assert a['qa']['retouchPerformed'] is False and a['qa']['sourcePngBytesPreserved'] is True
        assert (ROOT/a['qa']['report']).is_file()
        outputs[out['originalFile']]=out
    assert len(attempts)==5 and len(outputs)==4 and len(blocked)==1
    panther_attempts=[a for a in attempts.values() if a['subjectId']==PANTHER]
    assert len(panther_attempts)==2 and len({a['calledAtUtc'] for a in panther_attempts})==1
    assert all(a['concurrentDispatchGroup']=='v160-initial' for a in panther_attempts)
    assert j['subjectRestrictions']==[{'subjectId':PANTHER,'status':'blocked_from_further_generation_and_gameplay','refusedAttemptId':'v160-panther-three-quarter-1','concurrentOutputId':PANTHER,'concurrentRequestAlreadyInFlight':True,'retainedFor':'inspection_only','retryPerformed':False}]
    for identity,e in entries.items():
        raw=(ROOT/e['path']).read_bytes();assert raw[:8]==b'\x89PNG\r\n\x1a\n' and raw[12:16]==b'IHDR'
        w,h,depth,colour=unpack('>IIBB',raw[16:26]);assert [w,h]==e['dimensions'] and (depth,colour)==(8,6)
        assert sha256(raw).hexdigest()==e['sha256'] and len(raw)==e['bytes']
        assert e['alphaExtrema'][0]==0 and 250<=e['alphaExtrema'][1]<=255
        assert set(e['alphaCounts'])=={'zero','low1to31','atLeast32'} and sum(e['alphaCounts'].values())==w*h
        assert e['alphaCounts']['zero']>0 and e['alphaCounts']['atLeast32']>0
        x0,y0,x1,y1=e['alphaBounds32'];assert 0<x0<x1<w and 0<y0<y1<h
        assert len(e['anchor'])==2 and all(math.isfinite(v) and 0<=v<=1 for v in e['anchor'])
        assert 0<e['widthFactor']<=12 and e['mirrorSafe'] is False
        assert e['artisticallyApproved'] is False and e['completeAnimationCycle'] is False and e['category']=='enemy'
        assert e['sourceUrls'] and all(url.startswith('https://') for url in e['sourceUrls'])
        assert e['generationMethod']=='image_gen' and e['visualStatus']=='GENERATED_REVIEW_PENDING' and not e.get('reuseOf')
        a=attempts[e['selectedAttemptId']];assert a['targetId']==identity and a['output']['selectedPath']==e['path']
        for key in ('sha256','bytes','dimensions','alphaExtrema','alphaCounts','alphaBounds32'):assert e[key]==a['output'][key]
        assert e['cameraElevation']==(90 if e['projection']=='topdown' else 35) and e['facing']=='east'
    assert entries[PANTHER]['displayOnly'] is True and entries[PANTHER]['runtimeUse']=='inspection_only'
    assert all(not e.get('displayOnly') for k,e in entries.items() if k!=PANTHER)
    col=entries[COLONIAL+'__three_quarter_east'];rhino=entries[RHINO+'__three_quarter_east']
    col_height=col['widthFactor']*10*1237/1199
    assert math.isclose(col_height,6.4*10*1233/1254,abs_tol=1e-8)
    assert math.isclose(rhino['widthFactor']*15*1102/1402,col_height*1.4,abs_tol=1e-8)
    assert col['sourceWork']=='ORI' and col['dimensions']==[1199,1312]
    assert m['supersededDefaultViews']==[] and m['aliasReuses']==j['sameBatchReuses']==[]
    disk={p.relative_to(ROOT).as_posix() for p in (ROOT/'assets/enemies/individual_v160').glob('*.png')}
    assert disk=={e['path'] for e in entries.values()}
    assert j['summary']=={'toolCalls':5,'generatedOutputs':4,'technicalFailures':0,'blockedOutputs':1,'newSelectedPngs':4,'newRuntimePngs':3,'newInspectionPngs':1,'sameBatchAliasReuses':0,'catalogEntriesAdded':4,'notSelectedAfterQa':0,'deferredWithoutGeneration':4}
    assert m['generationResults']==j['plannedOutcomes'] and m['deferredTargets']==j['deferredTargets']
    assert {d['subjectId'] for d in m['deferredTargets']}==DEFERRED
    for review in j['referenceOnlyReviews']:
        assert review['subjectId'] in DEFERRED and review['generatorCalls']==0
        report=load(review['report']);assert report['generatorCalls']==0 and report['attempts']==report['entries']==[]
        assert not any(a['subjectId']==review['subjectId'] for a in attempts.values())
    assert TARGET.read_text()==compile_addendum(m) and load(RECONCILIATION.relative_to(ROOT))==reconciliation(m)
    result=reconciliation(m);assert (result['newPngCount'],result['newRuntimePngCount'],result['newInspectionPngCount'],result['totalPngCount'])==(4,3,1,780)
    print('V160:4 original PNGs (3 runtime,1 inspection), genuine concurrent refusal and70 immutable historical files verified.')

if __name__=='__main__':validate()
