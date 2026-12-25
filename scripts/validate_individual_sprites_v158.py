#!/usr/bin/env python3
"""Validate V158 source provenance, explicit dorsal revisions and shared Call PNG."""
from hashlib import sha256
import json
import math
from pathlib import Path
from struct import unpack
from build_individual_sprite_registry_v158 import ROOT,MANIFEST,TARGET,RECONCILIATION,HISTORICAL_MANIFESTS,historical_entries,compile_addendum,reconciliation
from validate_individual_sprites_v154 import historical_blocked_subjects

BASE='d19ba3cd2df88222052cbbe89cb7eeee164056dd'
# The complete pin-set digest is updated only after the final reference inputs are assembled.
HISTORY_HASH='4084c2fa590c2c97f70fffd67654204e4a3e45b34fe51b81713b4ab2b795a6b3'
EXPECTED_IDS={'annalee_call__topdown_v158','fr_call_copy__topdown_v158','fr_wy_recovery_tech__topdown_v158','fr_f97_auriga_soldier__three_quarter_east'}
DORSAL_REVISIONS={'annalee_call','fr_call_copy','fr_wy_recovery_tech'}
def load(path):return json.loads((ROOT/path).read_text())
def digest(path):return sha256((ROOT/path).read_bytes()).hexdigest()

def validate():
    m=load(MANIFEST.relative_to(ROOT));j=load(m['generationJournal'])
    assert m['version']==j['version']==158 and m['baseCommit']==j['baseCommit']==BASE
    assert m['historicalManifests']==list(HISTORICAL_MANIFESTS)
    pins=m['historicalSha256'];assert sha256(json.dumps(pins,sort_keys=True).encode()).hexdigest()==HISTORY_HASH
    for path,expected in pins.items():assert digest(path)==expected,f'Historical file changed: {path}'
    old={e['id']:e for e in historical_entries()};assert len(old)==205
    entries={e['id']:e for e in m['entries']}
    assert set(entries)==EXPECTED_IDS and len(m['entries'])==4 and not set(entries)&set(old)
    assert {e['id'] for e in m['plannedExports']}==EXPECTED_IDS|{'fr_david__three_quarter_east'}
    blocked=historical_blocked_subjects()
    for version in range(154,158):
        blocked.update(a['subjectId'] for a in load(f'data/generation-individual-sprites-v{version}.json')['attempts'] if a.get('outcome')=='blocked')
    assert len(blocked)==58
    central=m['centralRefusalSnapshot'];assert digest(central['path'])==central['sha256']
    central_keys={(r['category'],r['subject'],r['workOrVariant']) for r in load(central['path'])['subjects']}
    for subject,info in m['subjects'].items():assert subject not in blocked and tuple(info['centralIdentity']) not in central_keys
    refs={r['filename']:r for r in j['referenceCatalog']['images']};assert len(refs)==len(j['referenceCatalog']['images'])
    for r in refs.values():
        assert r['inspected'] and r['url'].startswith('https://') and r['bytes']>0 and len(r['sha256'])==64
    attempts={};outputs={}
    for a in j['attempts']:
        assert a['attemptId'] not in attempts and a['targetId'] in entries
        assert a['subjectId']==entries[a['targetId']]['subjectId'] and a['subjectId'] not in blocked
        assert a['tool']=='image_gen.imagegen' and a['outcome']=='generated' and a['transparentBackground'] is True
        assert a['prompt'].strip() and 1<=len(a['referencedImages'])<=5
        for r in a['referencedImages']:
            if r['kind']=='reference':assert r['file'] in refs and r['sha256']==refs[r['file']]['sha256']
            elif r['kind']=='historical_generated_view':assert r['path'] in pins and r['sha256']==pins[r['path']] and r['sourceCommit']==BASE
            elif r['kind']=='edit_target':assert r['file'] in outputs and r['sha256']==outputs[r['file']]['sha256']
            else:
                assert r['kind']=='generated_view' and r['fromAttemptId'] in attempts
                source=attempts[r['fromAttemptId']]['output'];assert r['sha256']==source['sha256']
        out=a['output'];assert Path(out['originalFile']).name==out['originalFile'] and out['originalFile'] not in outputs
        assert out['disposition'] in ('selected_review_pending','not_selected_after_qa')
        assert out['bytes']>0 and len(out['sha256'])==64
        if out['disposition']=='not_selected_after_qa':assert not out.get('selectedPath')
        attempts[a['attemptId']]=a;outputs[out['originalFile']]=out
    selected=[a for a in attempts.values() if a['output']['disposition']=='selected_review_pending'];assert len(selected)==3
    for identity,e in entries.items():
        raw=(ROOT/e['path']).read_bytes();assert raw[:8]==b'\x89PNG\r\n\x1a\n' and raw[12:16]==b'IHDR'
        w,h,depth,colour=unpack('>IIBB',raw[16:26]);assert [w,h]==e['dimensions'] and (depth,colour)==(8,6)
        assert sha256(raw).hexdigest()==e['sha256'] and len(raw)==e['bytes']
        assert e['alphaExtrema'][0]==0 and 250<=e['alphaExtrema'][1]<=255
        assert sum(e['alphaCounts'].values())==w*h and e['alphaCounts']['zero']>0 and e['alphaCounts']['atLeast32']>0
        x0,y0,x1,y1=e['alphaBounds32'];assert 0<x0<x1<w and 0<y0<y1<h
        assert len(e['anchor'])==2 and all(math.isfinite(v) and 0<=v<=1 for v in e['anchor'])
        assert 0<e['widthFactor']<=12 and e['mirrorSafe'] is False and e['facing']=='east'
        assert e['artisticallyApproved'] is False and e['completeAnimationCycle'] is False
        assert e['sourceUrls'] and all(url.startswith('https://') for url in e['sourceUrls'])
        if e['subjectId'] in DORSAL_REVISIONS:
            assert e['projection']=='topdown' and e['cameraElevation']==90 and e['supersedesView']==e['subjectId']
            assert e['supersedesView'] in old and old[e['supersedesView']]['path']!=e['path']
        else:assert e['projection']=='three-quarter' and e['cameraElevation']==35 and not e.get('supersedesView')
        if e.get('reuseOf'):
            assert identity=='fr_call_copy__topdown_v158' and e['reuseOf']=='annalee_call__topdown_v158'
            source=entries[e['reuseOf']]
            for key in ('path','sha256','bytes','dimensions','anchor','drawWidth','widthFactor','facing','mirrorSafe'):assert e[key]==source[key]
            assert e['generationMethod']=='same_identity_reuse' and e['visualStatus']=='REUSED_SOURCE_REVIEW_PENDING' and not e.get('selectedAttemptId')
        else:
            assert e['generationMethod']=='image_gen' and e['visualStatus']=='GENERATED_REVIEW_PENDING'
            a=attempts[e['selectedAttemptId']];assert a['targetId']==identity and a['output']['selectedPath']==e['path']
            assert a['output']['disposition']=='selected_review_pending'
            for key in ('sha256','bytes','dimensions','alphaExtrema','alphaCounts','alphaBounds32'):assert e[key]==a['output'][key]
    call=entries['annalee_call__topdown_v158'];tech=entries['fr_wy_recovery_tech__topdown_v158']
    assert math.isclose(call['drawWidth'],56*642/864,abs_tol=1e-8)
    assert math.isclose(call['widthFactor'],6*642/864,abs_tol=1e-8)
    assert math.isclose(tech['widthFactor'],6*(694/1254)/(880/1536),abs_tol=1e-8)
    assert {e['subjectId'] for e in m['supersededDefaultViews']}==DORSAL_REVISIONS
    for row in m['supersededDefaultViews']:
        assert row['newId']==row['subjectId']+'__topdown_v158' and row['oldId']==row['subjectId'] and row['historicalPngRetained'] is True
    new_paths={e['path'] for e in entries.values()}
    disk={p.relative_to(ROOT).as_posix() for folder in ('characters','enemies') for p in (ROOT/f'assets/{folder}/individual_v158').glob('*.png')}
    assert new_paths==disk and len(new_paths)==3 and not new_paths&{e['path'] for e in old.values()}
    assert j['summary']=={'toolCalls':len(attempts),'generatedOutputs':len(attempts),'technicalFailures':0,'blockedOutputs':0,'newSelectedPngs':3,'sameBatchAliasReuses':1,'catalogEntriesAdded':4,'notSelectedAfterQa':len(attempts)-len(selected),'deferredWithoutGeneration':1}
    assert m['aliasReuses']==j['sameBatchReuses'] and len(m['aliasReuses'])==1
    assert m['generationResults']==j['plannedOutcomes']
    deferred=[r for r in m['generationResults'] if r['status']=='deferred_reference_gap'];assert len(deferred)==1 and deferred[0]['subjectId']=='fr_david'
    david=load(j['referenceOnlyReview']['report']);assert david['summary']['generatorCalls']==0 and david['summary']['decision']=='deferred_reference_gap'
    assert not any(a['subjectId']=='fr_david' for a in attempts.values())
    assert TARGET.read_text()==compile_addendum(m) and load(RECONCILIATION.relative_to(ROOT))==reconciliation(m)
    print(f'V158: three original PNGs, four entries, one same-batch alias, three explicit dorsal revisions; {len(pins)} historical files unchanged.')

if __name__=='__main__':validate()
