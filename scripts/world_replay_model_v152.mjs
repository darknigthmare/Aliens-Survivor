// Shared Node/browser driver boundary. Simulation state changes only through public game APIs.
export const REPLAY_HZ=60;
export const REPLAY_BASELINE='9bcba397415d75e2ccde1c323c6afd2af1393356';
export async function createReplayRuntime(root,scenario='horde'){
 const load=p=>import(new URL('prototype/'+p+'.mjs',root));
 const [engine,horde,hadley,squad,specialists,rewards,convoy,driver]=await Promise.all(['world-engine','world-horde','world-hadley','world-squad','world-specialists','world-rewards','world-convoy','world-driver'].map(load));
 const world=scenario==='convoy'?hadley.hadley:horde.hadleyHorde;
 return {world,state:engine.beginWorld(world),engine,horde,squad,specialists,rewards,convoy,driver};
}
export function dispatchReplayCommand(rt,command){
 const {world,state:s}=rt,[api,...args]=command;
 switch(api){
  case 'interact':return rt.engine.interact(world,s);
  case 'mobilize':return rt.specialists.mobilize(world,s);
  case 'squad':return rt.squad.commandSquad(world,s,...args);
  case 'member':return rt.squad.orderMember(world,s,...args);
  case 'board':return rt.engine.boardOrLeave(world,s);
  case 'choose':return rt.horde.chooseHorde(s,...args);
  case 'reward':return rt.rewards.chooseChest(s,...args);
  case 'convoy':return rt.convoy.convoyAction(world,s,...args);
  case 'driver':return rt.driver.driverAction(world,s,...args);
  default:throw Error('Unknown replay command '+api);
 }
}
export function applyReplayFrame(rt,frame){
 const before=rt.state.time,tick=rt.state.tick,prior=rt.engine.actor(rt.state),position={x:prior.x,y:prior.y},shotAt=rt.state.shotAt;
 const replies=(frame.commands??[]).map(command=>({command,reply:dispatchReplayCommand(rt,command)}));
 rt.engine.stepWorld(rt.world,rt.state,frame.input??{},1/REPLAY_HZ);
 const actor=rt.engine.actor(rt.state);
 return {advanced:rt.state.tick>tick,activeSeconds:rt.state.time-before,distanceTravelled:Math.hypot(actor.x-position.x,actor.y-position.y),fired:rt.state.shotAt!==shotAt,replies};
}
export function replaySnapshot(rt){
 const s=rt.state,v=s.vehicles[s.seat];
 return {tick:s.tick,time:s.time,result:s.result,hp:s.hp,zone:s.zone,seat:s.seat,player:{x:s.player.x,y:s.player.y,heading:s.player.heading},vehicle:v?{kind:v.kind,x:v.x,y:v.y,speed:v.speed,heading:v.heading,fuel:v.maintenance.fuel,drive:v.maintenance.drive}:null,kills:s.kills,horde:s.horde?{elapsed:s.horde.elapsed,rng:s.horde.rng,kills:s.horde.kills,level:s.horde.level,xp:s.horde.xp,offers:[...s.horde.offers],contacts:s.horde.enemies.length,hold:s.horde.hold,rewards:s.horde.rewards.chests.length}:null,squad:s.squad?.members.map(m=>({id:m.id,hp:m.hp,recruited:m.recruited,aboard:m.aboard,zone:m.zone})),convoy:s.convoy?{mode:s.convoy.mode,index:s.convoy.index,points:s.convoy.points.length,escort:s.convoy.escort.state}:null,driver:s.driver?{mode:s.driver.mode,phase:s.driver.phase,assisted:s.driver.assisted}:null};
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const preference=['multishot','damage','cadence','regen','armor','range','heal'];
function chooseIndex(ids){return ids.map((id,index)=>({index,rank:preference.indexOf(id)})).sort((a,b)=>(a.rank<0?99:a.rank)-(b.rank<0?99:b.rank)||a.index-b.index)[0]?.index??0}
export function baselinePilot(rt,frameIndex,scenario='horde'){
 const s=rt.state,time=frameIndex/REPLAY_HZ,commands=[];
 const opening=scenario==='extraction'?[]:[['interact'],['interact'],['interact'],['mobilize'],['squad','triangle'],...(scenario==='horde'?[]:[['board']])];
 if(frameIndex<opening.length)commands.push(opening[frameIndex]);
 if(s.horde?.offers.length)commands.push(['choose',chooseIndex(s.horde.offers)]);
 if(s.horde?.rewards.pending)commands.push(['reward',chooseIndex(s.horde.rewards.pending.offers)]);
 if(s.result!=='playing')return {input:{},commands};
 if(scenario==='horde'){
  if(frameIndex===20*60)commands.push(['board']);
  if(frameIndex===10*60)commands.push(['squad','line']);
  if(frameIndex===15*60)commands.push(['squad','triangle']);
 }
 if(scenario==='extraction'){
  if(frameIndex===0&&s.seat>=0)commands.push(['board']);
  const goal=rt.world.extraction,dx=goal.x-s.player.x,dy=goal.y-s.player.y,range=Math.hypot(dx,dy);
  if(range<4&&frameIndex%30===0)commands.push(['interact']);
  return {input:s.seat>=0?{brake:true,fire:true}:range>3?{x:dx/range,y:dy/range,sprint:true,fire:true}:{fire:true},commands};
 }
 if(scenario==='convoy'){
  if(frameIndex===8)commands.push(['convoy','add',{zone:'lv426',x:1108,y:445}]);
  if(frameIndex===9)commands.push(['convoy','add',{zone:'lv426',x:1005,y:445}]);
  if(frameIndex===10)commands.push(['convoy','start','pilot']);
  if(frameIndex===60*6)commands.push(['convoy','stop']);
  if(frameIndex===60*8)commands.push(['convoy','start','pilot']);
  return {input:{fire:true},commands};
 }
 const v=s.vehicles[s.seat];
 if(!v)return {input:{x:time<20?.12*Math.cos(time):0,y:time<20?.12*Math.sin(time):0,fire:true},commands};
 // The first short straight clears the parked loader. The controller then
 // follows a north-side loop through normal throttle, steering and braking.
 const center={x:rt.world.start.x+40,y:rt.world.start.y-65},radius=34;
 const a=Math.atan2(v.y-center.y,v.x-center.x),radial=Math.hypot(v.x-center.x,v.y-center.y);
 const tangent=a-Math.PI/2,correction=clamp((radial-radius)/radius,-.85,.85);
 const desired=time<2?0:tangent-Math.atan(correction),delta=wrap(desired-v.heading);
 const speed=13,forward=clamp((speed-Math.abs(v.speed))*.13,.04,.65);
 return {input:{forward:Math.abs(delta)>1.3?.08:forward,turn:clamp(delta*1.7,-1,1),brake:Math.abs(delta)>2.2&&Math.abs(v.speed)>5,fire:true},commands};
}

export function extractionWarmupPilot(rt,frameIndex){
 const opening=[['interact'],['interact'],['interact'],['mobilize'],['squad','triangle'],['board']],commands=frameIndex<opening.length?[opening[frameIndex]]:[];
 if(rt.state.horde?.offers.length)commands.push(['choose',chooseIndex(rt.state.horde.offers)]);
 return {input:{brake:true,fire:true},commands};
}
