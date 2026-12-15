#!/usr/bin/env python3
"""Validate V159 authored flanks, additive history and genuine generation records."""
from hashlib import sha256
import json
import math
from pathlib import Path
from struct import unpack
from build_individual_sprite_registry_v159 import ROOT,MANIFEST,TARGET,RECONCILIATION,HISTORICAL_MANIFESTS,historical_entries,compile_addendum,reconciliation
from validate_individual_sprites_v154 import historical_blocked_subjects

BASE='419c256e77d8151e978dd813167cb2fc5f29027c'
HISTORY_HASH='c3d8b68b7a723cffdd14e95ccd7a75cdf0f0f9e2fd619b3ad66e647ce5443151'
SUBJECT='fr_f97_auriga_soldier'
TOP=SUBJECT+'__topdown_v159'
WEST=SUBJECT+'__three_quarter_west'
DEFERRED={'fr_fte_synth_sniper','fr_joe_hazard'}
def load(path):return json.loads((ROOT/path).read_text())
def digest(path):return sha256((ROOT/path).read_bytes()).hexdigest()

def validate():
    m=load(MANIFEST.relative_to(ROOT));j=load(m['generationJournal'])
    assert m['version']==j['version']==159 and m['baseCommit']==j['baseCommit']==BASE
    assert m['historicalManifests']==list(HISTORICAL_MANIFESTS)
    pins=m['historicalSha256'];assert sha256(json.dumps(pins,sort_keys=True).encode()).hexdigest()==HISTORY_HASH
    for path,expected in pins.items():assert digest(path)==expected,f'Historical file changed: {path}'
    old={e['id']:e for e in historical_entries()};assert len(old)==209
    entries={e['id']:e for e in m['entries']}
    assert set(entries)=={TOP,WEST} and len(m['entries'])==2 and not set(entries)&set(old)
    assert {e['id'] for e in m['plannedExports']}=={TOP,WEST}|{s+'__three_quarter_east' for s in DEFERRED}
    blocked=historical_blocked_subjects()
    for version in range(154,159):
        blocked.update(a['subjectId'] for a in load(f'data/generation-individual-sprites-v{version}.json')['attempts'] if a.get('outcome')=='blocked')
    assert len(blocked)==58 and not ({SUBJECT}|DEFERRED)&blocked
    central=m['centralRefusalSnapshot'];assert digest(central['path'])==central['sha256']
    central_keys={(r['category'],r['subject'],r['workOrVariant']) for r in load(central['path'])['subjects']}
    assert len(central_keys)==15
    for subject,info in m['subjects'].items():assert subject not in blocked and tuple(info['centralIdentity']) not in central_keys
    refs={r['filename']:r for r in j['referenceCatalog']['images']};assert len(refs)==len(j['referenceCatalog']['images'])
    for r in refs.values():assert r['inspected'] and r['url'].startswith('https://') and r['bytes']>0 and len(r['sha256'])==64
    attempts={};outputs={}
    for a in j['attempts']:
        assert a['attemptId'] not in attempts and a['targetId'] in entries
        assert a['subjectId']==SUBJECT and a['subjectId'] not in blocked
        assert a['tool']=='image_gen.imagegen' and a['outcome']=='generated' and a['transparentBackground'] is True
        assert a['prompt'].strip() and 1<=len(a['referencedImages'])<=5
        for r in a['referencedImages']:
            assert r['inspectedBeforeGeneration'] is True
            if r['kind']=='reference':assert r['file'] in refs and r['sha256']==refs[r['file']]['sha256']
            elif r['kind']=='historical_generated_view':assert r['path'] in pins and r['sha256']==pins[r['path']] and r['sourceCommit']==BASE
            else:assert r['kind']=='edit_target' and r['file'] in outputs and r['sha256']==outputs[r['file']]['sha256']
        out=a['output'];assert Path(out['originalFile']).name==out['originalFile'] and out['originalFile'] not in outputs
        assert out['disposition'] in ('selected_review_pending','not_selected_after_qa')
        assert out['bytes']>0 and len(out['sha256'])==64
        if out['disposition']=='not_selected_after_qa':assert not out.get('selectedPath')
        assert a['qa']['retouchPerformed'] is False and a['qa']['sourcePngBytesPreserved'] is True
        attempts[a['attemptId']]=a;outputs[out['originalFile']]=out
    selected=[a for a in attempts.values() if a['output']['disposition']=='selected_review_pending'];assert len(selected)==2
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
        assert a['output']['disposition']=='selected_review_pending'
        for key in ('sha256','bytes','dimensions','alphaExtrema','alphaCounts','alphaBounds32'):assert e[key]==a['output'][key]
    top=entries[TOP];west=entries[WEST]
    assert top['projection']=='topdown' and top['cameraElevation']==90 and top['facing']=='east' and top['anchor']==[.5,.5]
    assert top['supersedesView']==SUBJECT and old[SUBJECT]['path']!=top['path']
    assert math.isclose(top['widthFactor'],6*693/1170,abs_tol=1e-8)
    assert math.isclose(top['drawWidth'],56*693/1170,abs_tol=1e-8)
    assert west['projection']=='three-quarter' and west['cameraElevation']==35 and west['facing']=='west'
    assert west['projectionDefault'] is False and west['runtimeUse']=='authored_character_direction'
    assert west['directionCoverage']==['west_authored'] and not west.get('supersedesView')
    assert math.isclose(west['widthFactor'],6.4*1233/1183,abs_tol=1e-8)
    assert math.isclose(west['anchor'][1],(39+(1254*.958-16)*1183/1233)/1254,abs_tol=1e-8)
    assert m['supersededDefaultViews']==[{'subjectId':SUBJECT,'projection':'topdown','oldId':SUBJECT,'newId':TOP,'historicalPngRetained':True}]
    paths={e['path'] for e in entries.values()};disk={p.relative_to(ROOT).as_posix() for p in (ROOT/'assets/enemies/individual_v159').glob('*.png')}
    assert paths==disk and len(paths)==2 and not paths&{e['path'] for e in old.values()}
    assert j['summary']=={'toolCalls':4,'generatedOutputs':4,'technicalFailures':0,'blockedOutputs':0,'newSelectedPngs':2,'sameBatchAliasReuses':0,'catalogEntriesAdded':2,'notSelectedAfterQa':2,'deferredWithoutGeneration':2}
    assert len(attempts)==4 and m['aliasReuses']==j['sameBatchReuses']==[]
    assert m['generationResults']==j['plannedOutcomes'] and m['deferredTargets']==j['deferredTargets']
    assert {r['subjectId'] for r in m['generationResults'] if r['status']=='deferred_reference_gap'}==DEFERRED
    assert {r['subjectId'] for r in j['referenceOnlyReviews']}==DEFERRED
    for r in j['referenceOnlyReviews']:
        review=load(r['report']);assert review['summary']['generatorCalls']==0 and review['summary']['decision']=='deferred_reference_gap'
        assert review['attempts']==[] and review['entries']==[] and r['generatorCalls']==0
        assert not any(a['subjectId']==r['subjectId'] for a in attempts.values())
    assert TARGET.read_text()==compile_addendum(m) and load(RECONCILIATION.relative_to(ROOT))==reconciliation(m)
    print(f'V159: two original PNGs, one dorsal revision and one authored west flank; {len(pins)} historical files unchanged; two reference-only reports.')

if __name__=='__main__':validate()
