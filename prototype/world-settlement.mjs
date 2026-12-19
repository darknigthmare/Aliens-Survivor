// One expedition save slot. Write its terminal receipt first, then advance the
// profile's serial and both balances in the same profile write. A reload can
// retry after a storage error without re-awarding a previous extraction.
import {loadProfile,saveProfile} from "./meta.mjs";
import {worldAccess} from "./progression.mjs";
import {hadleyHorde,HORDE} from "./world-horde.mjs";
import {encodeWorld,decodeWorld,LEGACY_WORLD_ACCESS_VERSION} from "./world-engine.mjs";

const slot="aliens-survivor-expedition-1-"+hadleyHorde.id;
const terminal=s=>s?.worldId===hadleyHorde.id && !!s.horde && (s.result==="complete" || s.result==="lost");
export function expeditionCredits(s) {
  if (!terminal(s) || s.horde.receipt===0) return 0;
  const h=s.horde, won=s.result==="complete";
  if (won && h.hold!==HORDE.holdDuration) return 0;
  // Same base as Survival, one point per contact. Cap the time bonus at
  // arrival so parking in a vehicle cannot earn unlimited passive credits.
  const base=Math.floor(h.kills/5)+10*Math.floor(Math.min(h.elapsed,HORDE.duration)/60);
  return Math.floor(base*(won?12:6)/5);
}
export function prepareExpeditionReceipt(storage,s) {
  if (!terminal(s) || s.horde.receipt!==null) return;
  const {profile,source}=loadProfile(storage);
  const next=(profile.expeditionSerial??0)+1;
  if (source!=="indisponible" && Number.isSafeInteger(next)) s.horde.receipt=next;
}
export function settleExpedition(storage,s) {
  if (!terminal(s) || s.horde.receipt===null) return null;
  try {
    const raw=storage.getItem(slot);
    if (raw!==encodeWorld(s) || !decodeWorld(raw,hadleyHorde)) return null;
    const {profile,source}=loadProfile(storage);
    const legacyResume=s.accessVersion===LEGACY_WORLD_ACCESS_VERSION;
    if (source==="indisponible" || !worldAccess(profile,s.worldId,{legacyResume}).allowed) return null;
    const credits=expeditionCredits(s), serial=profile.expeditionSerial??0;
    if (s.horde.receipt<=serial) return {paid:false,credits};
    if (s.horde.receipt!==serial+1 || !Number.isSafeInteger(credits) || credits<0) return null;
    profile.expeditionSerial=s.horde.receipt;
    profile.credits+=credits;
    profile.earned+=credits;
    return saveProfile(storage,profile)?{paid:true,credits}:null;
  } catch {return null;}
}
