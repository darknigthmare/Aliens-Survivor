// Hadley expedition, original tuning in seconds (bible 00 §5, 11 §4, 157 §6).
// Derive the phase from saved clocks. Only the spawn code advances the RNG,
// checks placement and enforces the shared cap including scheduled elites.
const CYCLE = 135, RISE = 90, SURGE = 25, LAST_APPROACH = 6 * CYCLE;
const OPEN = 900, DEFENCE = 30, NOTICE = 8;

function wave(elapsed, hold) {
  if (elapsed >= OPEN && hold > 0) {
    if (hold < 20) return {id:"hold", label:"Défense", remaining:20 - hold, pressure:1.1};
    return {id:"finale", label:"Ruée finale", remaining:Math.max(0, DEFENCE - hold), pressure:1.5};
  }
  // Six 20 s breathers. The last minute before the pad opens stays contested.
  // Delaying evacuation resumes ordinary cycles, even after a long saved run.
  const approach = elapsed >= LAST_APPROACH && elapsed < OPEN;
  const t = approach ? elapsed - LAST_APPROACH : (elapsed >= OPEN ? elapsed - OPEN : elapsed) % CYCLE;
  const rise = approach ? 60 : RISE;
  if (t < rise) return {id:"rise", label:"Montée", remaining:rise - t, pressure:.7 + .6 * t / rise};
  const end = approach ? OPEN - LAST_APPROACH : RISE + SURGE;
  if (t < end) return {id:"surge", label:"Assaut", remaining:end - t, pressure:1.5};
  return {id:"lull", label:"Accalmie", remaining:CYCLE - t, pressure:.35};
}

export function hordePhase(h) {
  const {elapsed, hold = 0} = h;
  const phase = wave(elapsed, hold);
  const {id, remaining, pressure} = phase;
  const eliteIn = h.nextElite - elapsed;
  let warning = "", warningCue = "";
  if (id === "hold" && remaining <= NOTICE) {
    warningCue = "hordeRush";
    warning = "Ruée dans " + Math.ceil(remaining) + " s";
  }
  else if (eliteIn > 0 && eliteIn <= NOTICE) {
    warningCue = "hordeElite";
    const simultaneous = id === "rise" && Math.ceil(remaining) === Math.ceil(eliteIn);
    warning = (simultaneous ? "Élite + assaut" : "Élite") + " dans " + Math.ceil(eliteIn) + " s";
  }
  else if (id === "rise" && remaining <= NOTICE) {
    warningCue = "hordeAssault";
    warning = "Assaut dans " + Math.ceil(remaining) + " s";
  }

  // Pressure controls actual contacts per second. Varying pack size changes
  // the rhythm without also multiplying the budget when a rank is crossed.
  const progress = Math.min(1, elapsed / OPEN);
  const rate = (.6 + 2.5 * progress) * pressure;
  const assault = id === "surge" || id === "finale";
  const packSize = id === "lull" ? 1 : 1 + Math.floor(4 * progress) + Number(assault);
  const huggerChance = id === "lull" ? .1 : .15 + .15 * progress + (assault ? .1 : 0);
  return {...phase, warning, warningCue, interval:packSize / rate, packSize, huggerChance};
}
