// Explicit pose lists also let build_standalone embed these files without network access.
const cache = Object.create(null);
export function loadFilmCreature(id) {
  if (Object.hasOwn(cache,id)) return cache[id];
  if (typeof Image === "undefined") return null;
  const frames = {};
  if (id === "runner") {
    for (const pose of ["alert","stalk_a","passing","stalk_b"]) {
      const frame = new Image();
      frame.src = new URL(`../assets/enemies/xeno_runner/alien3_1992/${pose}.png`,import.meta.url);
      frames[pose] = frame;
    }
  } else if (id === "protomorph") {
    for (const pose of ["alert","stalk_a","passing","stalk_b"]) {
      const frame = new Image();
      frame.src = new URL(`../assets/enemies/xeno_protomorph/covenant_2017/${pose}.png`,import.meta.url);
      frames[pose] = frame;
    }
  } else if (id === "stompy") {
    for (const pose of ["alert","stalk_a","passing","stalk_b"]) {
      const frame = new Image();
      frame.src = new URL(`../assets/enemies/xeno_stompy/isolation_2014/${pose}.png`,import.meta.url);
      frames[pose] = frame;
    }
  } else return null; // Big Chap remains unproduced; v145 records the new refusal separately.
  cache[id] = frames;
  return frames;
}
