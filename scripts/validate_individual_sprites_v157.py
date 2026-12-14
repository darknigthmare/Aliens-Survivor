#!/usr/bin/env python3
"""Validate V157 production provenance, additive assets, reuse and state selection."""
from hashlib import sha256
import json
import math
from pathlib import Path
from struct import unpack
from build_individual_sprite_registry_v157 import ROOT, MANIFEST, TARGET, RECONCILIATION, HISTORICAL_MANIFESTS, historical_entries, compile_addendum, reconciliation
from validate_individual_sprites_v154 import historical_blocked_subjects

BASE='d76f2657b81ba265be0f8088a3ff589b157b413d'
HISTORY_HASH='109d7b248f1b46932a474229ac0427fd4abd48b623635419eebec3fcf1f45b01'
EXPECTED_IDS={'fr_call_copy__three_quarter_east','fr_wy_recovery_tech__three_quarter_east','fr_wy_recovery_lead__three_quarter_east','vehicle_m577__three_quarter_west','vehicle_ud4l__three_quarter_west','vehicle_ud4l__landed_three_quarter_west'}
def load(p): return json.loads((ROOT/p).read_bytes())
def digest(p): return sha256((ROOT/p).read_bytes()).hexdigest()

def validate():
    manifest=load(MANIFEST.relative_to(ROOT));journal=load(manifest['generationJournal'])
    assert manifest['version']==journal['version']==157 and manifest['baseCommit']==journal['baseCommit']==BASE
    assert manifest['historicalManifests']==list(HISTORICAL_MANIFESTS)
    pins=manifest['historicalSha256']
    assert sha256(json.dumps(pins,sort_keys=True).encode()).hexdigest()==HISTORY_HASH
    for path,expected in pins.items(): assert digest(path)==expected,f'Historical asset changed: {path}'
    old={e['id']:e for e in historical_entries()}
    assert len(old)==199
    entries={e['id']:e for e in manifest['entries']}
    assert set(entries)==EXPECTED_IDS and len(manifest['entries'])==6 and not set(old)&set(entries)
    assert {e['id'] for e in manifest['plannedExports']}==EXPECTED_IDS
    blocked=historical_blocked_subjects()
    for version in (154,155,156):
        blocked.update(a['subjectId'] for a in load(f'data/generation-individual-sprites-v{version}.json')['attempts'] if a.get('outcome')=='blocked')
    central=manifest['centralRefusalSnapshot'];assert digest(central['path'])==central['sha256']
    central_keys={(r['category'],r['subject'],r['workOrVariant']) for r in load(central['path'])['subjects']}
    assert len(blocked)==58
    for subject,info in manifest['subjects'].items():
        assert subject not in blocked and tuple(info['centralIdentity']) not in central_keys
    refs={r['filename']:r for r in journal['referenceCatalog']['images']}
    assert len(refs)==len(journal['referenceCatalog']['images'])
    assert all(r['inspected'] and r['url'].startswith('https://') and r['bytes']>0 and len(r['sha256'])==64 for r in refs.values())
    attempts={};generated={}
    for attempt in journal['attempts']:
        identity=attempt['attemptId'];assert identity not in attempts
        assert attempt['targetId'] in entries and attempt['subjectId']==entries[attempt['targetId']]['subjectId']
        assert attempt['tool']=='image_gen.imagegen' and attempt['outcome']=='generated' and attempt['transparentBackground'] is True
        assert attempt['prompt'].strip() and 1<=len(attempt['referencedImages'])<=5
        for ref in attempt['referencedImages']:
            kind=ref['kind']
            if kind=='reference': assert ref['file'] in refs and ref['sha256']==refs[ref['file']]['sha256']
            elif kind=='historical_generated_view': assert ref['path'] in pins and ref['sha256']==pins[ref['path']] and ref['sourceCommit']==BASE
            elif kind=='edit_target': assert ref['file'] in generated and ref['sha256']==generated[ref['file']]['sha256']
            else:
                assert kind=='generated_view' and ref['fromAttemptId'] in attempts
                original=attempts[ref['fromAttemptId']]['output']
                assert ref['path']==original['selectedPath'] and ref['sha256']==original['sha256']
        out=attempt['output'];assert Path(out['originalFile']).name==out['originalFile'] and out['originalFile'] not in generated
        assert out['disposition'] in ('selected_review_pending','not_selected_after_qa')
        assert out['bytes']>0 and len(out['sha256'])==64
        if out['disposition']=='not_selected_after_qa': assert not out.get('selectedPath')
        attempts[identity]=attempt;generated[out['originalFile']]=out
    selected=[a for a in attempts.values() if a['output']['disposition']=='selected_review_pending']
    assert len(attempts)==6 and len(selected)==5
    new_paths=set()
    for identity,e in entries.items():
        b=(ROOT/e['path']).read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and b[12:16]==b'IHDR'
        w,h,depth,colour=unpack('>IIBB',b[16:26]);assert [w,h]==e['dimensions'] and (depth,colour)==(8,6)
        assert sha256(b).hexdigest()==e['sha256'] and len(b)==e['bytes']
        assert e['alphaExtrema'][0]==0 and 250<=e['alphaExtrema'][1]<=255
        assert sum(e['alphaCounts'].values())==w*h and e['alphaCounts']['zero']>0 and e['alphaCounts']['atLeast32']>0
        x0,y0,x1,y1=e['alphaBounds32'];assert 0<x0<x1<w and 0<y0<y1<h
        assert len(e['anchor'])==2 and all(math.isfinite(v) and 0<=v<=1 for v in e['anchor'])
        assert 0<e['widthFactor']<=12 and e['mirrorSafe'] is False
        assert e['projection']=='three-quarter' and e['cameraElevation']==35
        assert e['artisticallyApproved'] is False and e['completeAnimationCycle'] is False
        assert e['sourceUrls'] and all(url.startswith('https://') for url in e['sourceUrls'])
        if e.get('reuseOf'):
            source=old[e['reuseOf']]
            assert identity=='fr_wy_recovery_lead__three_quarter_east' and e['reuseOf']=='fr_wy_commando__three_quarter_east'
            for key in ('path','sha256','bytes','dimensions','anchor','widthFactor','facing','mirrorSafe'):assert e[key]==source[key]
            assert e['generationMethod']=='same_identity_reuse' and e['visualStatus']=='REUSED_SOURCE_REVIEW_PENDING'
            assert not e.get('selectedAttemptId')
        else:
            assert e['generationMethod']=='image_gen' and e['visualStatus']=='GENERATED_REVIEW_PENDING'
            a=attempts[e['selectedAttemptId']];assert a['targetId']==identity
            assert a['output']['disposition']=='selected_review_pending' and a['output']['selectedPath']==e['path']
            for key in ('sha256','bytes','dimensions','alphaExtrema','alphaCounts','alphaBounds32'):assert e[key]==a['output'][key]
            new_paths.add(e['path'])
        if e['category']=='vehicle':
            assert e['projectionDefault'] is False and e['facing']=='west' and e['runtimeWindowDegrees']==7.5
            assert e['runtimeUse']=='authored_vehicle_renderer'
            assert (e.get('airborneOnly') is True)==(identity=='vehicle_ud4l__three_quarter_west')
            assert (e.get('landedOnly') is True)==(identity!='vehicle_ud4l__three_quarter_west')
        else: assert e['facing']=='east' and e.get('projectionDefault',True) is True
    on_disk={p.relative_to(ROOT).as_posix() for folder in ('enemies','vehicles') for p in (ROOT/f'assets/{folder}/individual_v157').glob('*.png')}
    assert new_paths==on_disk and len(new_paths)==5
    assert journal['summary']=={'toolCalls':6,'generatedOutputs':6,'technicalFailures':0,'blockedOutputs':0,'newSelectedPngs':5,'historicalReusedPngs':1,'catalogEntriesAdded':6,'notSelectedAfterQa':1}
    assert manifest['aliasReuses']==journal['historicalReuses'] and len(manifest['aliasReuses'])==1
    assert manifest['generationResults']==journal['plannedOutcomes']
    assert TARGET.read_text()==compile_addendum(manifest)
    assert load(RECONCILIATION.relative_to(ROOT))==reconciliation(manifest)
    print(f'V157: five new PNGs, one unchanged reuse, six recorded calls, independent west vehicle states; {len(pins)} historical files unchanged.')

if __name__=='__main__': validate()
