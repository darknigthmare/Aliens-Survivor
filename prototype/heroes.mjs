// Hero identities for Survie, Extraction and Archives (bible 07_ABILITIES §5).
// Every passive and active ability is a gameplay adaptation, never a film fact.
// Values are prototype tuning, measured in simulation ticks (60 per second).

export const HERO_TICK = 60;

export const HERO_DEFS = Object.freeze({
  marine: {
    name: "Marine colonial",
    passive: "Polyvalent : seul à pouvoir partir avec n’importe quelle arme.",
    active: {id: "sprint", label: "Sprint", cooldown: 20 * HERO_TICK, duration: 3 * HERO_TICK,
      effect: "Vitesse +60 % pendant 3 s."}
  },
  dwayne_hicks: {
    name: "Dwayne Hicks",
    passive: "Discipline de tir : le M41A tire 10 % plus vite.",
    active: {id: "cover_order", label: "Ordre de couverture", cooldown: 45 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : toutes les armes +25 % de dégâts et 20 % plus rapides."}
  },
  jenette_vasquez: {
    name: "Jenette Vasquez",
    passive: "Chasseuse d’élites : +15 % de dégâts contre les élites et la Reine.",
    active: {id: "sustained_fire", label: "Feu nourri", cooldown: 50 * HERO_TICK, duration: 5 * HERO_TICK,
      effect: "5 s : cadence doublée, déplacement −30 %."}
  },
  mark_drake: {
    name: "Mark Drake",
    passive: "Position de tir : immobile, toutes les armes tirent 8 % plus vite.",
    active: {id: "heavy_lock", label: "Verrouillage lourd", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : les ennemis à moins de 220 px sont ralentis de 50 % et subissent +15 % de dégâts."}
  },
  william_hudson: {
    name: "William Hudson",
    passive: "Détecteur permanent : le boîtier affiche les contacts à 350 px en continu. Part avec un M41A de secours.",
    active: {id: "tracker_sweep", label: "Balayage M314", cooldown: 40 * HERO_TICK, duration: 8 * HERO_TICK,
      effect: "8 s : détection à 900 px, tous les contacts subissent +15 % de dégâts."}
  },
  ellen_ripley: {
    name: "Ellen Ripley",
    passive: "Sang-froid : le M240 crache ses flammes 15 % plus souvent.",
    active: {id: "improvise", label: "Improvisation", cooldown: 60 * HERO_TICK, duration: 1,
      effect: "Trois charges explosent autour d’elle et elle récupère 25 PV."}
  },
  rain_carradine: {
    name: "Rain Carradine",
    passive: "Agilité : vitesse de déplacement +10 %.",
    active: {id: "andy_link", label: "Coordination avec Andy", cooldown: 50 * HERO_TICK, duration: 6 * HERO_TICK,
      effect: "6 s : les ennemis à moins de 260 px sont ralentis de 50 %."}
  }
});

export const heroDefinition = crewId => HERO_DEFS[crewId] ?? null;

export function heroState() {
  return {ready: 0, until: 0, uses: 0};
}

export function validHeroState(h, tick) {
  const int = v => Number.isSafeInteger(v) && v >= 0;
  return h !== null && typeof h === "object" && !Array.isArray(h) &&
    Object.keys(h).length === 3 && int(h.ready) && int(h.until) && int(h.uses) &&
    h.until <= tick + 60 * HERO_TICK && h.ready <= tick + 90 * HERO_TICK;
}

const activeId = s => heroDefinition(s.crewId)?.active.id;
export const heroActive = (s, id) => Boolean(s.hero) && activeId(s) === id && s.tick < s.hero.until;
export const heroCooldownLeft = s => s.hero ? Math.max(0, s.hero.ready - s.tick) : 0;

// Activation is refused while paused, outside a run or during cooldown.
export function triggerHero(s, effects) {
  const def = heroDefinition(s.crewId);
  if (!def || !s.hero || s.state !== "run" || s.paused || s.tick < s.hero.ready) return false;
  s.hero.ready = s.tick + def.active.cooldown;
  s.hero.until = s.tick + def.active.duration;
  s.hero.uses++;
  if (def.active.id === "improvise") effects.improvise?.();
  if (def.active.id === "tracker_sweep") effects.sweep?.(900, def.active.duration);
  return true;
}

// Damage multiplier applied once per hit inside hurtEnemy.
export function heroDamageFactor(s, e, p) {
  let f = 1;
  const elite = e.type === "elite" || e.type === "queen";
  if (s.crewId === "jenette_vasquez" && elite) f *= 1.15;
  if (heroActive(s, "cover_order")) f *= 1.25;
  if (heroActive(s, "tracker_sweep")) f *= 1.15;
  if (heroActive(s, "heavy_lock") && Math.hypot(e.x - p.x, e.y - p.y) < 220) f *= 1.15;
  return f;
}

// Interval multiplier applied when a weapon sets its cooldown after a shot.
export function heroIntervalFactor(s, weaponId) {
  let f = 1;
  if (s.crewId === "dwayne_hicks" && weaponId === "weapon_m41a") f *= .9;
  if (s.crewId === "ellen_ripley" && weaponId === "weapon_m240") f *= .85;
  if (s.crewId === "mark_drake" && s.p.marineLastStep < s.tick - 1) f *= .92;
  if (heroActive(s, "cover_order")) f *= .8;
  if (heroActive(s, "sustained_fire")) f *= .5;
  return f;
}

export function heroSpeedFactor(s) {
  let f = 1;
  if (s.crewId === "rain_carradine") f *= 1.1;
  if (heroActive(s, "sprint")) f *= 1.6;
  if (heroActive(s, "sustained_fire")) f *= .7;
  return f;
}

export function heroEnemySpeedFactor(s, e) {
  const p = s.p, d = Math.hypot(e.x - p.x, e.y - p.y);
  if (heroActive(s, "heavy_lock") && d < 220) return .5;
  if (heroActive(s, "andy_link") && d < 260) return .5;
  return 1;
}

// Hudson keeps a short, permanent tracker field.
export function heroRadar(s) {
  if (s.crewId !== "william_hudson") return;
  // A wider pulse (weapon or sweep) still running is left untouched.
  if (s.radarUntil > s.tick + 2 && s.radarRange >= 350) return;
  s.radarUntil = s.tick + 2;
  s.radarRange = 350;
}
