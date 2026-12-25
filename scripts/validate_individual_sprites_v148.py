#!/usr/bin/env python3
"""Check real delivered exports, unavailable views and additive V148 provenance."""
from collections import Counter
from hashlib import sha256
import json
import math
from struct import unpack
from build_individual_sprite_registry_v148 import ROOT, MANIFEST, TARGET, RECONCILIATION, compile_addendum, reconciliation

SUBJECTS = {'fr_dd_guardian', 'fr_dd_titan', 'fr_neomorph', 'fr_resurrection_warrior',
            'fr_dd_drone', 'fr_dd_runner', 'fr_dd_chestburster', 'fr_dd_queen'}
PLANNED = {s+'__three_quarter_east' for s in SUBJECTS} | {'fr_dd_guardian','fr_dd_titan','fr_dd_chestburster','fr_dd_queen'}

def validate():
    m=json.loads(MANIFEST.read_text(encoding='utf-8'))
    assert m['version']==148 and len(m['plannedExports'])==12
    assert {r['id'] for r in m['plannedExports']}==PLANNED
    assert m['historicalManifests']==['data/individual-sprites-v145.json','data/individual-sprites-v146.json','data/individual-sprites-v147.json']
    entries={e['id']:e for e in m['entries']}
    assert len(entries)==len(m['entries']) and entries
    paths={e['path'] for e in entries.values()}
    assert len(paths)==len(entries), 'this batch declares no aliases'
    assert paths=={p.relative_to(ROOT).as_posix() for p in (ROOT/'assets/enemies/individual_v148').glob('*.png')}
    for identity,e in entries.items():
        assert identity in PLANNED and e['subjectId']==identity.split('__three_quarter_')[0]
        assert e['path']==f'assets/enemies/individual_v148/{identity}.png'
        data=(ROOT/e['path']).read_bytes()
        assert data[:8]==b'\x89PNG\r\n\x1a\n' and data[12:16]==b'IHDR'
        w,h,depth,colour=unpack('>IIBB',data[16:26])
        assert [w,h]==e['dimensions'] and depth==8 and colour==6
        assert len(data)==e['bytes'] and sha256(data).hexdigest()==e['sha256']
        # A max alpha of254 is legitimate near-opacity, not an opaque backdrop.
        assert e['alphaExtrema'][0]==0 and 250<=e['alphaExtrema'][1]<=255
        assert sum(e['alphaCounts'].values())==w*h and e['alphaCounts']['zero']>0
        x0,y0,x1,y1=e['alphaBounds32'];assert 0<x0<x1<w and 0<y0<y1<h
        assert len(e['anchor'])==2 and all(math.isfinite(x) and 0<=x<=1 for x in e['anchor'])
        assert math.isfinite(e['widthFactor']) and 0<e['widthFactor']<=12
        oblique='__three_quarter_' in identity
        assert e['projection']==('three-quarter' if oblique else 'topdown') and e['facing']=='east'
        assert e['cameraElevation']==(35 if oblique else 90) and e['cameraElevationReference']=='degrees_above_ground_requested'
        expected=(['east_authored','west_mirrored'] if e['mirrorSafe'] else ['east_authored']) if oblique else ['east_authored','planar_rotation_runtime']
        assert e['directionCoverage']==expected and e['pose'] and e['limitations']
        assert e['sourceWork'] and len(e['sourceUrls'])>=2 and all(u.startswith('https://') for u in e['sourceUrls'])
        assert e['category']=='enemy' and e['visualStatus']=='GENERATED_REVIEW_PENDING'
        assert e['generationMethod']=='image_gen' and not e['artisticallyApproved'] and not e['completeAnimationCycle']
    assert entries['fr_dd_guardian__three_quarter_east']['mirrorSafe'] is False
    assert entries['fr_neomorph__three_quarter_east']['mirrorSafe'] is True

    journal=json.loads((ROOT/m['generationJournal']).read_text(encoding='utf-8'))
    attempts=journal['attempts'];by_attempt={a['attemptId']:a for a in attempts}
    assert len(attempts)==len(by_attempt)
    references=journal['referenceCatalog']['images']
    reference_names=Counter(r['filename'] for r in references)
    assert all(r['url'].startswith('https://') and r['sha256'] and r['bytes']>0 and r['inspected'] for r in references)
    for a in attempts:
        assert a['targetId'] in PLANNED and a['prompt'] and a['referencedImages']
        for ref in a['referencedImages']:
            if ref['kind']=='reference':
                assert reference_names[ref['file']]==1, f"Reference catalog mismatch: {ref['file']}"
            else:
                assert ref['kind']=='generated_view' and any(x.get('output',{}).get('originalFile')==ref['file'] for x in attempts)
        assert a['tool']=='image_gen.imagegen' and a['transparentBackground'] is True
        if a['outcome']=='blocked':
            assert a['error'] and a['requestId'] and 'output' not in a
        else:
            assert a['outcome']=='generated' and a['output']['disposition'] in ('selected_review_pending','superseded_not_exported')
    selected=[a for a in attempts if a.get('output',{}).get('disposition')=='selected_review_pending']
    assert {a['targetId'] for a in selected}==set(entries)
    for identity,e in entries.items():
        a=by_attempt[e['selectedAttemptId']]
        assert a['targetId']==identity and a['outcome']=='generated'
        assert a['output']['selectedPath']==e['path'] and a['output']['sha256']==e['sha256']
    outcomes=m['generationResults'];assert outcomes==journal['plannedOutcomes']
    assert {r['id'] for r in outcomes}==PLANNED and len(outcomes)==12
    allowed={'generated_review_pending','generation_blocked','deferred_after_subject_refusal'}
    for r in outcomes:
        assert r['status'] in allowed, f"Unfinished outcome: {r['id']}"
        if r['status']=='generated_review_pending': assert r['path']==entries[r['id']]['path']
        else:
            assert r['path'] is None and r['id'] not in entries
            if r['status']=='generation_blocked':assert any(a['targetId']==r['id'] and a['outcome']=='blocked' for a in attempts)
            else:
                assert not any(a['targetId']==r['id'] for a in attempts)
                assert any(a['subjectId']==r['subjectId'] and a['outcome']=='blocked' for a in attempts)
    assert journal['summary']=={'toolCalls':len(attempts),'generatedOutputs':sum(a['outcome']=='generated' for a in attempts),
       'blockedOutputs':sum(a['outcome']=='blocked' for a in attempts),'selectedPngs':len(entries),
       'supersededOutputs':sum(a.get('output',{}).get('disposition')=='superseded_not_exported' for a in attempts),
       'deferredViews':sum(a['status']=='deferred_after_subject_refusal' for a in outcomes)}
    assert TARGET.read_text(encoding='utf-8')==compile_addendum(m)
    assert json.loads(RECONCILIATION.read_text(encoding='utf-8'))==reconciliation(m)
    print(f"V148: {len(entries)} original PNGs; {len(attempts)} actual tool outcomes; no animation-cycle or 1:1 certification.")

if __name__=='__main__':validate()
