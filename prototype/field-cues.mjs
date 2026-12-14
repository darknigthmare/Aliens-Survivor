// A renderer subscribes to a particular playthrough. Headless simulations and saves
// carry no sound/particle state, and restored games never replay historical events.
const queues = new WeakMap();
export const fieldObserved = run => queues.has(run);
// Single, original field-console sample per event, sharing the normal voice budget.
export const HORDE_SOUNDS = Object.freeze({
  hordeAssault: "radio", hordeElite: "warrior", hordeRush: "alarm",
  hordeFinale: "alarm", hordeChest: "power", hordeRank: "confirm"
});
const stationAlerts=new Set(["huggerTap","huggerClasp","swimmerCoil","swimmerRush","joeWake","joeWindup","empArm","empPulse","seegsonRestore","rankUp"]);
export function isFieldAlert(id) {
  if(id==="gridAlarm"||id==="gridBreach"||id==="gridReady")return true;
  if(id==="incidentAlarm"||id==="liftReady"||id==="sectorClear")return true;
  return stationAlerts.has(id) || Object.hasOwn(HORDE_SOUNDS,id) || id.startsWith("queen") || id === "alarm" || id === "extract" || id === "tracker" || id === "trackerContact";
}
export function observeField(run) {
  if (!queues.has(run)) queues.set(run, []);
}
export function signalField(run, id, x, y, angle = 0, emitter) {
  const queue = queues.get(run);
  if (!queue) return;
  if (queue.length >= 64) {
    if (!isFieldAlert(id)) return;
    const replace = queue.findIndex(cue => !isFieldAlert(cue.id));
    if (replace === -1) return;
    queue.splice(replace, 1);
  }
  const cue={id,x,y,angle,tick:run.tick,zone:run.zone};
  // Optional presentation provenance. Legacy, support, NPC and vehicle calls
  // keep their exact cue shape; no render attachment enters the simulation.
  if(emitter?.kind==="player_primary"&&typeof emitter.crewId==="string"&&typeof emitter.weaponId==="string")
    cue.emitter={kind:emitter.kind,crewId:emitter.crewId,weaponId:emitter.weaponId};
  queue.push(cue);
}
export function consumeField(run) {
  const queue = queues.get(run);
  return queue?.length ? queue.splice(0) : [];
}
