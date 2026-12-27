"""Compare two actual-world replay reports without calling smoke tests a performance verdict."""
import argparse,json
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__);p.add_argument('before',type=Path);p.add_argument('after',type=Path);p.add_argument('output',type=Path);p.add_argument('--require-ten-minutes',action='store_true');args=p.parse_args()
a=json.loads(args.before.read_text());b=json.loads(args.after.read_text());assert a['inputTraceSha256']==b['inputTraceSha256'],'Different frozen inputs'
assert a['browser']==b['browser'] and a['scriptSha256']==b['scriptSha256'],'Different browser or instrumentation'
assert a['sourceSha256']['scripts/world_replay_model_v152.mjs']==b['sourceSha256']['scripts/world_replay_model_v152.mjs'],'Different replay driver'
assert a['definition']==b['definition'],'Different benchmark definition';assert not a['errors'] and not b['errors'];assert not a['httpErrors'] and not b['httpErrors']
complete=a['completeTenMinuteRun'] and b['completeTenMinuteRun']
if args.require_ten_minutes:assert complete,'Both complete600-second wall runs are required'
rows=[]
for scope in ['intervals','simulationPerRenderFrame','renderWork']:
 for metric in ['p50Ms','p95Ms','p99Ms','maximumMs']:
  x=a['row'][scope][metric];y=b['row'][scope][metric];rows.append({'scope':scope,'metric':metric,'before':x,'after':y,'percentChange':(y/x-1)*100 if x else None})
source_paths=sorted(set(a['sourceSha256'])|set(b['sourceSha256']))
def state_summary(report):
 r=report['row'];out={k:r[k] for k in ['elapsedWallSeconds','inputSeconds','appliedFrames','advancedFrames','activeSeconds','choicePauseFrames','terminalFrame','terminalInputSeconds','result','stateSha256','maximumContacts','frames','imageDraws']}
 out.update({k:r.get(k) for k in ['distanceTravelled','movingFrames','firedFrames']});return out
report={'version':'v1.52','kind':'complete_ten_minute_pair' if complete else 'smoke_pair','inputTraceSha256':a['inputTraceSha256'],'sameFinalSimulationState':a['row']['stateSha256']==b['row']['stateSha256'],'before':state_summary(a),'after':state_summary(b),'timings':rows,'changedLoadedModules':[{'path':x,'before':a['sourceSha256'].get(x),'after':b['sourceSha256'].get(x)} for x in source_paths if a['sourceSha256'].get(x)!=b['sourceSha256'].get(x)],'limits':'Actual public API simulation and Canvas rendering, fixed baseline input trace. Early death, completion and choice pauses remain visible. Sequential shared-host measurements cannot attribute a timing change solely to code. Smoke timing is harness validation only. Heap is instrumented browser heap; no physical-mobile/GPU/temperature certification.'}
args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(report,indent=2)+'\n');print(report['kind'],'same final simulation state:',report['sameFinalSimulationState'])
