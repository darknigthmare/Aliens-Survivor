// Generate a baseline-only 600-second input trace, then replay unchanged against either build.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {registerHooks} from 'node:module';import {execFileSync} from 'node:child_process';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
import {createReplayRuntime,baselinePilot,extractionWarmupPilot,applyReplayFrame,replaySnapshot,REPLAY_HZ,REPLAY_BASELINE} from './world_replay_model_v152.mjs';
const mode=process.argv[2],output=process.argv[3];if(!['generate','replay'].includes(mode)||!output)throw Error('Usage: node scripts/replay_world_v152.mjs generate OUTPUT [--seconds 600] [--scenario horde|convoy|extraction] | replay TRACE --report OUTPUT [--baseline SHA]');
const arg=name=>{const i=process.argv.indexOf(name);return i<0?null:process.argv[i+1]},sha=b=>createHash('sha256').update(b).digest('hex');
const base=arg('--baseline')??REPLAY_BASELINE;const sourceRoot=path.resolve('.');let temporary;
function baselineRoot(commit){if(!/^[a-f0-9]{7,40}$/.test(commit))throw Error('Invalid baseline');const scratchRoot=fs.existsSync('/workspace')?'/workspace/scratch':os.tmpdir();fs.mkdirSync(scratchRoot,{recursive:true});temporary=fs.mkdtempSync(path.join(scratchRoot,'replay152-base-'));const archive=execFileSync('git',['archive',commit,'prototype'],{maxBuffer:32*1024*1024});execFileSync('tar',['-xf','-','-C',temporary],{input:archive});return temporary}
try{
 const generating=mode==='generate',scenario=generating?(arg('--scenario')??'horde'):JSON.parse(fs.readFileSync(output)).scenario;
 const root=generating||arg('--baseline')?baselineRoot(base):sourceRoot,loadedModules={};
 const prefix=pathToFileURL(root+'/prototype/').href;
 const hook=registerHooks({load(url,context,nextLoad){const result=nextLoad(url,context);if(url.startsWith(prefix)){const source=result.source??fs.readFileSync(new URL(url));loadedModules['prototype/'+url.slice(prefix.length)]=sha(typeof source==='string'?source:Buffer.from(source))}return result}});
 const rt=await createReplayRuntime(pathToFileURL(root+'/'),scenario),initial=replaySnapshot(rt);hook.deregister();
 const seconds=Number(arg('--seconds')??600);if(!Number.isFinite(seconds)||seconds<=0||seconds>600)throw Error('Invalid duration');
 const trace=generating?{version:'v1.52',baseline:base,scenario,hz:REPLAY_HZ,durationSeconds:seconds,source:'baselinePilot frozen from baseline game state; no current-build steering',initial,frames:[]}:JSON.parse(fs.readFileSync(output));
 const warmupReplies=[];
 if(generating&&scenario==='extraction'){
  trace.warmupFrames=[];
  for(let tick=0;tick<900*REPLAY_HZ;tick++){const frame=extractionWarmupPilot(rt,tick);trace.warmupFrames.push(frame);const result=applyReplayFrame(rt,frame);for(const reply of result.replies)warmupReplies.push({frame:tick,...reply})}
 }else for(const [tick,frame]of (trace.warmupFrames??[]).entries()){const result=applyReplayFrame(rt,frame);for(const reply of result.replies)warmupReplies.push({frame:tick,...reply})}
 const measuredInitial=replaySnapshot(rt);
 const frameLimit=generating?Math.round(seconds*REPLAY_HZ):Math.min(trace.frames.length,arg('--seconds')?Math.round(seconds*REPLAY_HZ):trace.frames.length);
 const sampleEvery=60,samples=[],commands=[];let activeSeconds=0,terminalFrame=null,pausedFrames=0,maximumContacts=0,advancedFrames=0,distanceTravelled=0,movingFrames=0,firedFrames=0;
 for(let tick=0;tick<frameLimit;tick++){
  const frame=generating?baselinePilot(rt,tick,scenario):trace.frames[tick];if(generating)trace.frames.push(frame);
  const result=applyReplayFrame(rt,frame);activeSeconds+=result.activeSeconds;distanceTravelled+=result.distanceTravelled;if(result.distanceTravelled>1e-6)movingFrames++;if(result.fired)firedFrames++;if(result.advanced)advancedFrames++;else if(rt.state.result==='playing')pausedFrames++;
  if(terminalFrame===null&&rt.state.result!=='playing')terminalFrame=tick;
  maximumContacts=Math.max(maximumContacts,rt.state.horde?.enemies.length??0);
  for(const reply of result.replies)commands.push({frame:tick,...reply});
  if(tick%sampleEvery===0)samples.push({frame:tick,...replaySnapshot(rt)});
 }
 const final=replaySnapshot(rt),encoded=rt.engine.encodeWorld(rt.state),stateSha256=sha(encoded),saveRoundTripValid=!!rt.engine.decodeWorld(encoded,rt.world);
 const report={version:'v1.52',mode,baseline:generating||arg('--baseline')?base:null,scenario,initial,measuredInitial,warmupFrames:trace.warmupFrames?.length??0,warmupReplies,final,frames:frameLimit,inputSeconds:frameLimit/REPLAY_HZ,activeSeconds,advancedFrames,distanceTravelled,movingFrames,firedFrames,terminalFrame,terminalInputSeconds:terminalFrame===null?0:(frameLimit-terminalFrame-1)/REPLAY_HZ,pausedChoiceFrames:pausedFrames,maximumContacts,stateSha256,saveRoundTripValid,commands,samples,limits:'Functional fixed-step simulation. No FPS, heap, heat or GPU claim. Terminal states remain terminal; no health, position, enemy, clock or outcome reassignment. APIs can legally heal or move actors. Same frozen input trace is replayed without adaptation.'};
 report.loadedModuleSha256=loadedModules;report.driverSha256=sha(fs.readFileSync(new URL('./world_replay_model_v152.mjs',import.meta.url)));
 if(generating){fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(trace)+'\n');report.inputTraceSha256=sha(fs.readFileSync(output));fs.writeFileSync(output+'.baseline.json',JSON.stringify(report,null,2)+'\n')}
 else{report.inputTraceSha256=sha(fs.readFileSync(output));const destination=arg('--report');if(!destination)throw Error('--report required');fs.writeFileSync(destination,JSON.stringify(report,null,2)+'\n')}
 console.log(JSON.stringify({scenario,frames:report.frames,activeSeconds:report.activeSeconds,result:final.result,hp:final.hp,contacts:maximumContacts,terminalFrame,stateSha256,inputTraceSha256:report.inputTraceSha256}));
}finally{if(temporary)fs.rmSync(temporary,{recursive:true,force:true})}
