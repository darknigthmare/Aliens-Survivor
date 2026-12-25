#!/usr/bin/env python3
"""Validate V155 art, historical reuse, source refusals and original PCM audio."""
from collections import Counter
from hashlib import sha256,sha1
import json,math,wave
from pathlib import Path
from struct import unpack
from build_individual_sprite_registry_v155 import ROOT,MANIFEST,TARGET,RECONCILIATION,HISTORICAL_MANIFESTS,compile_addendum,reconciliation
from validate_individual_sprites_v154 import historical_blocked_subjects

BASE_COMMIT="3cdc34ec128b1d8c86dfe85dac1aa38aabbeaae9"
HISTORY_HASH="6ebc2aaa5b05843fe6472633469a252c7109ed28ba7bf7fdf39a8dfb36076c94"
CENTRAL_REFUSAL_HASH="2bc45528b3a1007eb09a7fcc2ac515fa6c89053619a3e3c719c11e8de724771a"
REUSED_SHA="8ad404959144472f59318a032e75788c86411da8a562b8b4c613e40c47b2026d"
REUSED_BLOB="f4196387b4e5fad1a8ac17274f1119f31b468020"
EXPECTED_IDS={"fr_mantis_neca_2016","fr_mantis_neca_2016__three_quarter_east","vehicle_ud4l__three_quarter_east",
 "prop_space_jockey__three_quarter_east","prop_hadley_uplink__three_quarter","prop_hadley_uplink__topdown"}
EXPECTED_SUBJECTS={"fr_mantis_neca_2016","vehicle_ud4l","prop_space_jockey","prop_hadley_uplink"}
def load(p):return json.loads((ROOT/p).read_bytes())
def digest(p):return sha256((ROOT/p).read_bytes()).hexdigest()

def validate():
    m=load(MANIFEST.relative_to(ROOT));journal=load(m["generationJournal"])
    assert m["version"]==journal["version"]==155
    assert m["baseCommit"]==journal["baseCommit"]==BASE_COMMIT
    assert m["historicalManifests"]==list(HISTORICAL_MANIFESTS)==[f"data/individual-sprites-v{v}.json" for v in range(145,155)]
    assert sha256(json.dumps(m["historicalSha256"],sort_keys=True).encode()).hexdigest()==HISTORY_HASH
    for path,expected in m["historicalSha256"].items():assert digest(path)==expected,f"Historical file changed: {path}"
    historical=[e for p in HISTORICAL_MANIFESTS for e in load(p)["entries"]]
    assert (len(historical),len({e['path'] for e in historical}),len({e.get('subjectId',e['id']) for e in historical}))==(187,176,162)
    historical_ids={e['id'] for e in historical}
    blocked=historical_blocked_subjects()
    for a in load("data/generation-individual-sprites-v154.json")["attempts"]:
        if a.get("outcome")=="blocked":blocked.add(a["subjectId"])
    central=m["centralRefusalSnapshot"]
    assert central["sha256"]==CENTRAL_REFUSAL_HASH==digest(central["path"])
    assert central["repository"]=="darknigthmare/alien_base" and central["commit"]=="b7aad70211333c4d71859cd3adf5756eae706e8f"
    central_rows=load(central["path"])["subjects"]
    central_keys={(r["category"],r["subject"],r["workOrVariant"]) for r in central_rows}
    assert len(central_rows)==15 and len(blocked)==58
    assert set(m["subjects"])==EXPECTED_SUBJECTS
    for subject,info in m["subjects"].items():
        assert subject not in blocked and tuple(info["centralIdentity"]) not in central_keys,"A recorded refusal cannot be retried under a new view or alias"
    planned={e["id"]:e for e in m["plannedExports"]};entries={e["id"]:e for e in m["entries"]}
    assert set(planned)==set(entries)==EXPECTED_IDS and len(m["entries"])==6 and not historical_ids&EXPECTED_IDS
    assert {e["subjectId"] for e in entries.values()}==EXPECTED_SUBJECTS
    paths={e["path"] for e in entries.values()}
    on_disk={p.relative_to(ROOT).as_posix() for folder in ('enemies','props','vehicles','environment') for p in (ROOT/f'assets/{folder}/individual_v155').glob('*.png')}
    assert paths==on_disk and len(paths)==6 and not m["aliasReuses"]
    refs=journal["referenceCatalog"]["images"];names=Counter(r["filename"] for r in refs);by_ref={r['filename']:r for r in refs}
    assert all(n==1 for n in names.values())
    assert all(r["inspected"] and r["bytes"]>0 and len(r["sha256"])==64 and r["url"].startswith('https://') for r in refs)
    attempts=journal["attempts"];by_attempt={a["attemptId"]:a for a in attempts};generated={}
    assert len(attempts)==len(by_attempt)==7
    for a in attempts:
        assert a["targetId"] in planned and a["subjectId"]==planned[a["targetId"]]["subjectId"]
        assert a["subjectId"] not in blocked and a["projection"]==planned[a["targetId"]]["projection"]
        assert a["tool"]=="image_gen.imagegen" and a["transparentBackground"] is True and a["prompt"].strip()
        assert a["referencedImages"] and a["outcome"]=="generated" and not a.get("error")
        for r in a["referencedImages"]:
            if r["kind"]=="reference":assert r["file"] in names and r["sha256"]==by_ref[r["file"]]["sha256"]
            else:assert r["kind"]=="generated_view" and r["file"] in generated and r["sha256"]==generated[r["file"]]["sha256"]
        out=a["output"];assert out["originalFile"] not in generated and Path(out["originalFile"]).name==out["originalFile"]
        assert out["disposition"] in {"selected_review_pending","superseded_not_exported"}
        assert out["bytes"]>0 and len(out["sha256"])==64
        if out["disposition"]=="superseded_not_exported":assert not out.get("selectedPath")
        generated[out["originalFile"]]=out
    reuse=journal["historicalReuses"];assert len(reuse)==1
    reused=reuse[0];assert reused["targetId"]=="fr_mantis_neca_2016__three_quarter_east"
    assert reused["generatedInV155"] is False and reused["sourceCommit"]==central["commit"]
    assert reused["sourceRepository"]==central["repository"] and reused["sha256"]==REUSED_SHA and reused["sourceGitBlob"]==REUSED_BLOB
    assert reused["originalPrompt"] and reused["originalInputs"] and reused["originalPromptKey"]=="v10_mantis_kenner_oblique"
    assert reused["sourcePath"].endswith('exec-74f4ff2e-78c9-4cb6-a01c-12b26fd46c8e.png')
    for identity,e in entries.items():
        assert e["subjectId"]==planned[identity]["subjectId"] and e["projection"]==planned[identity]["projection"]
        b=(ROOT/e["path"]).read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and b[12:16]==b'IHDR'
        w,h,depth,colour=unpack('>IIBB',b[16:26]);assert [w,h]==e["dimensions"] and (depth,colour)==(8,6)
        assert len(b)==e["bytes"] and sha256(b).hexdigest()==e["sha256"]
        assert e["alphaExtrema"][0]==0 and 250<=e["alphaExtrema"][1]<=255
        assert sum(e["alphaCounts"].values())==w*h and e["alphaCounts"]["zero"]>0 and e["alphaCounts"]["atLeast32"]>0
        x0,y0,x1,y1=e["alphaBounds32"];assert 0<x0<x1<w and 0<y0<y1<h
        assert len(e["anchor"])==2 and all(math.isfinite(x) and 0<=x<=1 for x in e["anchor"])
        assert math.isfinite(e["widthFactor"]) and 0<e["widthFactor"]<=12
        assert e["category"]==m["subjects"][e["subjectId"]]["category"]
        assert e["visualStatus"]=="GENERATED_REVIEW_PENDING" and e["artisticallyApproved"] is False and e["completeAnimationCycle"] is False
        assert e["sourceWork"] and e["sourceUrls"] and all(u.startswith('https://') for u in e["sourceUrls"])
        assert e["mirrorSafe"] is False and e["directionCoverage"] and e["limitations"]
        if e.get("selectedReuseId"):
            assert identity==reused["targetId"] and e["selectedReuseId"]==reused["reuseId"] and e["path"]==reused["selectedPath"]
            assert e["generationMethod"]=="historical_image_gen_reuse" and e["cameraElevation"] is None and not e.get('selectedAttemptId')
            assert e["sha256"]==REUSED_SHA and sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==REUSED_BLOB
        else:
            a=by_attempt[e['selectedAttemptId']];out=a['output']
            assert e["generationMethod"]=="image_gen" and e["cameraElevation"]==(90 if e["projection"]=="topdown" else 35)
            assert e["cameraElevationReference"]=="degrees_above_ground_requested"
            assert a['targetId']==identity and out['disposition']=='selected_review_pending' and out['selectedPath']==e['path']
            for key in ('sha256','bytes','dimensions','alphaExtrema','alphaCounts','alphaBounds32'):assert e[key]==out[key]
    assert sum(a['output']['disposition']=='selected_review_pending' for a in attempts)==5
    assert entries['vehicle_ud4l__three_quarter_east']['runtimeWindowDegrees']==7.5 and entries['vehicle_ud4l__three_quarter_east']['airborneOnly'] is True
    assert journal['summary']=={'toolCalls':7,'generatedOutputs':7,'blockedOutputs':0,'newSelectedPngs':5,'historicalReusedPngs':1,'selectedPngs':6,'supersededOutputs':2,'rejectedQaOutputs':0}
    assert journal['plannedOutcomes']==m['generationResults'] and {r['id'] for r in m['generationResults']}==EXPECTED_IDS
    for r in m['generationResults']:
        assert r['path']==entries[r['id']]['path']
        assert r['status']==('reused_unchanged_review_pending' if entries[r['id']].get('selectedReuseId') else 'generated_review_pending')
    assert TARGET.read_text()==compile_addendum(m) and load(RECONCILIATION.relative_to(ROOT))==reconciliation(m)
    sounds=load('docs/art/v155/weather-audio-review.json');assert sounds['version']==155 and len(sounds['tracks'])==3
    assert {r['id'] for r in sounds['tracks']}=={'hadleyWind','hadleyRain','dropshipWash'}
    for r in sounds['tracks']:
        assert r['filmAudio'] is False and r['status']=='ORI_SYNTHESIZED_RUNTIME'
        assert digest(r['path'])==r['sha256'] and (ROOT/r['path']).stat().st_size==r['bytes']
        with wave.open(str(ROOT/r['path']),'rb') as wav:
            assert (wav.getnchannels(),wav.getsampwidth(),wav.getframerate(),wav.getnframes())==(1,2,24000,144000)
            pcm=wav.readframes(wav.getnframes());assert pcm[:2]==pcm[-2:],'Loop endpoint discontinuity'
        assert r['seconds']==6 and r['loopSeam']==0 and 0<r['peak']<1
    print('V155: six PNGs (five new + one pinned historical reuse), seven real calls, three original WAV loops; ten historical art batches preserved; local and central refusals checked.')

if __name__=='__main__':validate()
