#!/usr/bin/env python3
"""Validate V156 delivered art, state-specific selection, provenance and original PCM audio."""
from collections import Counter
from hashlib import sha256
import json,math,wave
from pathlib import Path
from struct import unpack
from build_individual_sprite_registry_v156 import ROOT,MANIFEST,TARGET,RECONCILIATION,HISTORICAL_MANIFESTS,compile_addendum,reconciliation
from validate_individual_sprites_v154 import historical_blocked_subjects
BASE_COMMIT='217334ac339461259d939fef7ba087f83c02a545'
HISTORY_HASH='3d30ff9e08ce17e223ce09db1a01bec2c896681086ecf69388dcd92769ef97c9'
CENTRAL_REFUSAL_HASH='2bc45528b3a1007eb09a7fcc2ac515fa6c89053619a3e3c719c11e8de724771a'
EXPECTED_IDS={'fr_snake_neca_2019','fr_snake_neca_2019__three_quarter_east','fr_bishop_copy__three_quarter_east','vehicle_m577__three_quarter_east','vehicle_ud4l__landed_three_quarter_east','prop_aps_cooling_tower__three_quarter'}
EXPECTED_SUBJECTS={'fr_snake_neca_2019','fr_bishop_copy','vehicle_m577','vehicle_ud4l','prop_aps_cooling_tower'}
def load(p):return json.loads((ROOT/p).read_bytes())
def digest(p):return sha256((ROOT/p).read_bytes()).hexdigest()

def validate():
 m=load(MANIFEST.relative_to(ROOT));journal=load(m['generationJournal'])
 assert m['version']==journal['version']==156
 assert m['baseCommit']==journal['baseCommit']==BASE_COMMIT
 assert m['historicalManifests']==list(HISTORICAL_MANIFESTS)==[f'data/individual-sprites-v{v}.json' for v in range(145,156)]
 assert sha256(json.dumps(m['historicalSha256'],sort_keys=True).encode()).hexdigest()==HISTORY_HASH
 for path,expected in m['historicalSha256'].items():assert digest(path)==expected,f'Historical file changed: {path}'
 historical=[e for p in HISTORICAL_MANIFESTS for e in load(p)['entries']]
 assert (len(historical),len({e['path'] for e in historical}),len({e.get('subjectId',e['id']) for e in historical}))==(193,182,165)
 historical_ids={e['id'] for e in historical};blocked=historical_blocked_subjects()
 for v in (154,155):
  for a in load(f'data/generation-individual-sprites-v{v}.json')['attempts']:
   if a.get('outcome')=='blocked':blocked.add(a['subjectId'])
 central=m['centralRefusalSnapshot'];assert central['sha256']==CENTRAL_REFUSAL_HASH==digest(central['path'])
 assert central['repository']=='darknigthmare/alien_base' and central['commit']=='b7aad70211333c4d71859cd3adf5756eae706e8f'
 central_rows=load(central['path'])['subjects'];central_keys={(r['category'],r['subject'],r['workOrVariant']) for r in central_rows}
 assert len(central_rows)==15 and len(blocked)==58 and set(m['subjects'])==EXPECTED_SUBJECTS
 for subject,info in m['subjects'].items():
  assert subject not in blocked and tuple(info['centralIdentity']) not in central_keys,'A recorded refusal cannot be retried under a new view or alias'
 planned={e['id']:e for e in m['plannedExports']};entries={e['id']:e for e in m['entries']}
 assert set(planned)==set(entries)==EXPECTED_IDS and len(m['entries'])==6 and not historical_ids&EXPECTED_IDS
 assert {e['subjectId'] for e in entries.values()}==EXPECTED_SUBJECTS
 paths={e['path'] for e in entries.values()}
 on_disk={p.relative_to(ROOT).as_posix() for folder in ('enemies','props','vehicles','environment') for p in (ROOT/f'assets/{folder}/individual_v156').glob('*.png')}
 assert paths==on_disk and len(paths)==6 and not m['aliasReuses'] and not journal['historicalReuses']
 refs=journal['referenceCatalog']['images'];names=Counter(r['filename'] for r in refs);by_ref={r['filename']:r for r in refs}
 assert all(n==1 for n in names.values())
 assert all(r['inspected'] and r['bytes']>0 and len(r['sha256'])==64 and r['url'].startswith('https://') for r in refs)
 attempts=journal['attempts'];by_attempt={a['attemptId']:a for a in attempts};generated={}
 assert len(attempts)==len(by_attempt)==10
 for a in attempts:
  assert a['targetId'] in planned and a['subjectId']==planned[a['targetId']]['subjectId']
  assert a['subjectId'] not in blocked and a['projection']==planned[a['targetId']]['projection']
  assert a['tool']=='image_gen.imagegen' and a['transparentBackground'] is True and a['prompt'].strip()
  assert a['referencedImages'] and a['outcome'] in ('generated','technical_error')
  for r in a['referencedImages']:
   if r['kind']=='reference':assert r['file'] in names and r['sha256']==by_ref[r['file']]['sha256']
   else:assert r['kind']=='generated_view' and r['file'] in generated and r['sha256']==generated[r['file']]['sha256']
  if a['outcome']=='technical_error':
   assert a['error'] and a['moderationRefusal'] is False and a['failureClass'] in ('transport_no_result_recovered','input_validation') and not a.get('output')
   continue
  assert not a.get('error');out=a['output']
  assert out['originalFile'] not in generated and Path(out['originalFile']).name==out['originalFile']
  assert out['disposition'] in ('selected_review_pending','superseded_not_exported')
  assert out['bytes']>0 and len(out['sha256'])==64
  if out['disposition']=='superseded_not_exported':assert not out.get('selectedPath')
  generated[out['originalFile']]=out
 for identity,e in entries.items():
  assert e['subjectId']==planned[identity]['subjectId'] and e['projection']==planned[identity]['projection']
  b=(ROOT/e['path']).read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and b[12:16]==b'IHDR'
  w,h,depth,colour=unpack('>IIBB',b[16:26]);assert [w,h]==e['dimensions'] and (depth,colour)==(8,6)
  assert len(b)==e['bytes'] and sha256(b).hexdigest()==e['sha256']
  assert e['alphaExtrema'][0]==0 and 250<=e['alphaExtrema'][1]<=255
  assert sum(e['alphaCounts'].values())==w*h and e['alphaCounts']['zero']>0 and e['alphaCounts']['atLeast32']>0
  x0,y0,x1,y1=e['alphaBounds32'];assert 0<x0<x1<w and 0<y0<y1<h
  assert len(e['anchor'])==2 and all(math.isfinite(x) and 0<=x<=1 for x in e['anchor'])
  assert math.isfinite(e['widthFactor']) and 0<e['widthFactor']<=12
  assert e['category']==m['subjects'][e['subjectId']]['category']
  assert e['visualStatus']=='GENERATED_REVIEW_PENDING' and e['artisticallyApproved'] is False and e['completeAnimationCycle'] is False
  assert e['sourceWork'] and e['sourceUrls'] and all(u.startswith('https://') for u in e['sourceUrls'])
  assert e['mirrorSafe'] is False and e['directionCoverage'] and e['limitations'] and e['pose']
  a=by_attempt[e['selectedAttemptId']];out=a['output']
  assert e['generationMethod']=='image_gen' and e['cameraElevation']==(90 if e['projection']=='topdown' else 35)
  assert e['cameraElevationReference']=='degrees_above_ground_requested'
  assert a['targetId']==identity and out['disposition']=='selected_review_pending' and out['selectedPath']==e['path']
  for key in ('sha256','bytes','dimensions','alphaExtrema','alphaCounts','alphaBounds32'):assert e[key]==out[key]
 landed=entries['vehicle_ud4l__landed_three_quarter_east']
 assert landed['projectionDefault'] is False and landed['landedOnly'] is True and landed.get('airborneOnly') is not True
 assert landed['runtimeWindowDegrees']==entries['vehicle_m577__three_quarter_east']['runtimeWindowDegrees']==7.5
 assert all(e.get('projectionDefault',True) is True for e in entries.values() if e is not landed)
 assert journal['summary']=={'toolCalls':10,'generatedOutputs':8,'technicalFailures':2,'blockedOutputs':0,'newSelectedPngs':6,'historicalReusedPngs':0,'selectedPngs':6,'supersededOutputs':2,'rejectedQaOutputs':0}
 assert journal['plannedOutcomes']==m['generationResults'] and {r['id'] for r in m['generationResults']}==EXPECTED_IDS
 for r in m['generationResults']:assert r['path']==entries[r['id']]['path'] and r['status']=='generated_review_pending'
 assert TARGET.read_text()==compile_addendum(m) and load(RECONCILIATION.relative_to(ROOT))==reconciliation(m)
 sounds=load('docs/art/v156/vehicle-audio-review.json');assert sounds['version']==156 and len(sounds['tracks'])==3
 assert {r['id'] for r in sounds['tracks']}=={'apcDrive','jetLift','jetSettle'} and sounds['physicalListeningPerformed'] is False
 expected={'apcDrive':96000,'jetLift':45600,'jetSettle':37200}
 for r in sounds['tracks']:
  assert r['filmAudio'] is False and r['status']=='ORI_SYNTHESIZED_RUNTIME'
  assert digest(r['path'])==r['sha256'] and (ROOT/r['path']).stat().st_size==r['bytes']
  with wave.open(str(ROOT/r['path']),'rb') as wav:
   assert (wav.getnchannels(),wav.getsampwidth(),wav.getframerate(),wav.getnframes())==(1,2,24000,expected[r['id']])
   pcm=wav.readframes(wav.getnframes())
   if r['loop']:assert pcm[:2]==pcm[-2:],'Loop endpoint discontinuity'
   else:assert pcm[:2]==pcm[-2:]==b'\0\0','One-shot attack/release endpoints must be zero'
  assert r['seconds']==expected[r['id']]/24000 and 0<r['peak']<1 and abs(r['dc'])<1e-5
 assert sounds['totalBytes']==sum(r['bytes'] for r in sounds['tracks'])==357732
 print('V156: six new PNGs, eight returned images, two separate technical failures, three original WAVs; eleven historical batches and explicit landed-state selection preserved.')
if __name__=='__main__':validate()
