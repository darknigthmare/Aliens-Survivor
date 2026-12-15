import {HUNT,HUNT_UNLOCK,HUNT_SUCCESS,isHunt} from "./hunt.mjs";
import {alertCreditBase,dynamicCreditUnits} from "./dynamic-alert.mjs";
import {ENDLESS_MISSION,ENDLESS_UNLOCK,isEndless} from "./endless.mjs";
import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {cleanOperation} from "./operation-stats.mjs";
import {SAS_DEFENSE} from "./success-stats.mjs";
import {usesDoorPressure} from "./door-pressure.mjs";
import {DEFAULT_DIFFICULTY,difficultyDefinition,difficultyOf} from "./difficulty.mjs";
import {butinCredits} from "./survie-butin-v143.mjs";
import {newProgression,validProgression,recordProgress,rainUnlocked,hasLegacyAccess} from "./progression.mjs";
export {CHAPTERS,FREE_CHAPTERS,chapterForMission,chapterUnlocked,missionAccess,profileAccessReason,worldAccess,recordProgress,hasLegacyAccess,isLegacyAccess} from "./progression.mjs";
// Méta-progression du prototype v1.23 (bible 22, BL-COH-07).
// Profil local : crédits de réquisition, réquisitions permanentes remboursables, déblocages par succès.
// Aucun serveur, aucune monnaie premium. Les valeurs sont des réglages de prototype.

import {ARCHETYPE_UNLOCKS,archetypeUnlocks,archetypeLockMission} from "./archetypes-v142.mjs";
export const PROFILE_KEY = "aliens-survivor-profile-v1";
export const PROFILE_BACKUP_KEY = PROFILE_KEY + ".backup";
export const PROFILE_VERSION = 4;
import {DIRECTIVES, DIRECTIVE_IDS, MAX_DIRECTIVES, MAX_ALERT, ALERT} from "./rules.mjs";

// Missions recevant les réquisitions permanentes (22 §1–2). Infini ne rapporte que du score.
// Archives reste une simulation sans récompense ; Opérations et Entraînement n'en reçoivent pas.
// v1.25 : les Survies de film donnent aussi crédits et score (réquisitions appliquées).
export const META_MISSIONS = new Set(["mission_survival", "mission_survival_derelict", "mission_survival_apc", ENDLESS_MISSION, "mission_extract", ...FILM_MISSIONS]);

// 22 §3. Les effets « puissance » sont réduits par rapport aux valeurs indicatives de 22 pour tenir le plafond
// de +35 % (metaPower). Coût d'un rang r = base × r ; Second souffle : coût fixe.
export const REQUISITIONS = Object.freeze([
  {id: "physique", key: "hp", label: "Entraînement physique", ranks: 5, base: 200, per: 3, effect: r => `+${3 * r} PV max`},
  {id: "blindage", key: "armor", label: "Blindage M3", ranks: 1, base: 400, per: 1, effect: r => `−${r} dégât reçu par coup`},
  {id: "perforantes", key: "damage", label: "Munitions perforantes", ranks: 5, base: 300, per: .02, effect: r => `+${2 * r} % dégâts`},
  {id: "maintenance", key: "interval", label: "Maintenance d'armes", ranks: 5, base: 300, per: .015, effect: r => `−${(1.5 * r).toLocaleString("fr-FR")} % intervalle de tir`},
  {id: "logistique", key: "refresh", label: "Logistique avancée", ranks: 3, base: 600, per: 1, effect: r => `+${r} renouvellement des offres`},
  {id: "aimant", key: "magnet", label: "Aimant de terrain", ranks: 3, base: 250, per: .15, effect: r => `+${15 * r} % rayon de ramassage`},
  {id: "briefing", key: "xp", label: "Briefing", ranks: 5, base: 350, per: .03, effect: r => `+${3 * r} % XP`},
  {id: "ecart", key: "banish", label: "Mise à l'écart", ranks: 3, base: 500, per: 1, effect: r => `+${r} « Écarter » par partie`},
  {id: "souffle", key: "revive", label: "Second souffle", ranks: 1, base: 2000, per: 1, flat: true, effect: () => "1 relevé par partie à 15 % PV"}
]);
export const REVIVE_RATIO = .15;
export const POWER_CAP = 1.35;
// Plafonds utilisés par la validation de sauvegarde (Écarter et renouvellements supplémentaires).
export const META_CAPS = Object.freeze({banish: 3, refresh: 3});
const byId = Object.fromEntries(REQUISITIONS.map(r => [r.id, r]));

export const rankCost = (id, rank) => byId[id].flat ? byId[id].base : byId[id].base * rank;
export const spentOn = (id, ranks) => Array.from({length: ranks}, (_, i) => rankCost(id, i + 1)).reduce((a, b) => a + b, 0);

// Déblocages (22 §4) que le prototype sait vérifier. Les autres héros de 22 ne sont pas jouables.
export const UNLOCKS = Object.freeze([
  {id:"success:boss_requisition",label:"Réquisition prioritaire",condition:"Ouvrir un coffre de boss hors Infini"},
  {id:HUNT_UNLOCK,label:"Chasse : Reine de LV-426",condition:"Vaincre la Reine dans son contrat ou son Opération"},
  {id:HUNT_SUCCESS,label:"Chasseur de Reine",condition:"Neutraliser la Reine puis extraire du contrat Chasse"},
  {id: ENDLESS_UNLOCK, label: "Infini · Hadley’s Hope", condition: "Extraire de la Survie de Hadley’s Hope (30 min)"},
  {id: "crew:marine", label: "Marine colonial", condition: "Disponible dès le départ", start: true},
  {id: "crew:rain_carradine", label: "Rain Carradine", condition: "Débloquer le chapitre Romulus"},
  {id: "crew:dwayne_hicks", label: "Dwayne Hicks", condition: "Extraire une fois (Extraction ou Survie)"},
  {id: "crew:jenette_vasquez", label: "Jenette Vasquez", condition: "Éliminer 15 élites en une partie"},
  {id: "crew:mark_drake", label: "Mark Drake", condition: "Atteindre le rang 8 du M56"},
  {id: "crew:william_hudson", label: "William Hudson", condition: "Survivre 10 min avec le détecteur équipé"},
  {id: "crew:ellen_ripley", label: "Ellen Ripley", condition: "Vaincre la Reine (Chambre de la Reine)"},
  {id: "weapon:weapon_m56", label: "M56 (arme de départ)", condition: "Atteindre le niveau 20"},
  {id: "weapon:weapon_m240", label: "M240 (arme de départ)", condition: "Brûler 30 œufs en une partie"},
  {id: "weapon:weapon_sentry", label: "Sentinelle (arme de départ)", condition: "Tenir le même sas sous menace pendant 60 s consécutives"},
  // v1.26 (BL-COH-41) : conditions ORIGINALES (ORI) des 10 héros et classes v1.25, liées à leur rôle.
  // Apone, Frost, Dietrich et Gorman suivent les conditions déjà écrites en 22 §4 ; les autres sont ORI.
  {id: "crew:sergeant_apone", label: "Sergent Apone", condition: "Extraire (Survie ou Extraction) avec 6 armes équipées"},
  {id: "crew:robert_frost", label: "Robert Frost", condition: "Tuer 200 ennemis avec des explosifs en une partie"},
  {id: "crew:cpl_dietrich", label: "Caporale Dietrich", condition: "Soigner 300 PV avec la mallette ou la trousse en une partie"},
  {id: "crew:lieutenant_gorman", label: "Lieutenant Gorman", condition: "Ouvrir 3 caisses en une partie"},
  {id: "crew:cpl_ferro", label: "Caporale Ferro", condition: "Gagner la Survie : convoi APC"},
  {id: "crew:bishop", label: "Bishop", condition: "Terminer une Opération sans perdre de PV à l'acide"},
  {id: "crew:annalee_call", label: "Annalee Call", condition: "Gagner la Survie de l'Auriga (F97)"},
  {id: "crew:walter", label: "Walter", condition: "Gagner la Survie de Planète 4 (C17)"},
  {id: "crew:class_scout", label: "Éclaireur (classe)", condition: "Éliminer 1 500 contacts en une partie"},
  {id: "crew:class_tech", label: "Technicien (classe)", condition: "Porter une arme de soutien au rang 8"},
  // BL-LORE-20 : conditions ORIGINALES (ORI) des quatre héros ajoutés ; aucune n'est un fait de film.
  {id: "crew:carter_burke", label: "Carter Burke", condition: "Atteindre le niveau 30"},
  {id: "crew:spunkmeyer", label: "Spunkmeyer", condition: "Ouvrir 5 caisses en une partie"},
  {id: "crew:wierzbowski", label: "Wierzbowski", condition: "Survivre 15 min en Survie"},
  {id: "crew:crowe", label: "Crowe", condition: "Détruire 25 œufs en une partie"},
  // BL-LORE-22 : archétypes (archetypes-v142.mjs), conditions ORIGINALES.
  ...ARCHETYPE_UNLOCKS,
  // v1.24 : directives (22 §5), débloquées par succès.
  ...DIRECTIVES.map(d => ({id: "directive:" + d.id, label: "Directive · " + d.label, condition: d.unlock}))
]);
const UNLOCK_IDS = new Set(UNLOCKS.map(u => u.id));
const START_UNLOCKS = UNLOCKS.filter(u => u.start).map(u => u.id);
// Les verrous ne s'appliquent qu'au mode Survie (22 §1 : rang 1, mode de progression). Les autres contrats restent libres.
export const LOCKED_MISSIONS = new Set(["mission_survival", "mission_survival_derelict", "mission_survival_apc", ENDLESS_MISSION]);

export function newProfile() {
  return {version: PROFILE_VERSION, credits: 0, earned: 0, ranks: Object.fromEntries(REQUISITIONS.map(r => [r.id, 0])),
    unlocks: [...START_UNLOCKS], runs: 0, bestScore: 0, lastRun: null,
    dossiers: [], daily: {date: "", best: 0}, choices: {directives: [], alert: 0, difficulty: DEFAULT_DIFFICULTY},progression:newProgression()};
}
// v1 → v2 (v1.24) : dossiers, défi quotidien, choix de directives et d'alerte. Migration non destructive (22 §9).
export function migrateProfile(p) {
  if(!p||typeof p!=="object"||Array.isArray(p)||![1,2,3].includes(p.version))return p;
  // Validate the old shape before granting its formerly open content. A corrupt current
  // profile is not a legacy profile, and a missing profile always uses newProfile().
  const keys=Object.keys(p).sort().join();
  const v1Keys="bestScore,credits,earned,lastRun,ranks,runs,unlocks,version";
  const oldKeys="bestScore,choices,credits,daily,dossiers,earned,lastRun,ranks,runs,unlocks,version";
  if(keys!==(p.version===1?v1Keys:oldKeys))return p;
  if(p.version===2&&(!p.choices||typeof p.choices!=="object"||Array.isArray(p.choices)||Object.keys(p.choices).sort().join()!=="alert,directives"))return p;
  const legacy=p&&[1,2].includes(p.version);
  const fields=legacy&&typeof p.lastRun==="string"?p.lastRun.split(":"):[];
  const counters=fields.length===8&&[1,4,5].every(i=>/^(0|[1-9]\d*)$/.test(fields[i])&&Number.isSafeInteger(Number(fields[i])));
  const hadleyWin=counters&&fields[0]==="mission_survival"&&fields[6]==="won"&&Number(fields[1])<=0xffffffff&&Number(fields[4])>=90000&&
    /^[a-z0-9_]{1,60}$/.test(fields[2])&&/^weapon_[a-z0-9_]{1,60}$/.test(fields[3])&&(!fields[7]||/^\d{4}-\d{2}-\d{2}$/.test(fields[7]));
  if (p && typeof p === "object" && p.version === 1) {
    p={...p, version: 2, dossiers: [], daily: {date: "", best: 0}, choices: {directives: [], alert: 0}};
  }
  if(p&&typeof p==="object"&&p.version===2)p={...p,version:3,choices:{...p.choices,difficulty:DEFAULT_DIFFICULTY}};
  if(!validProfileFields(p,true))return p;
  if(p?.version===3&&Array.isArray(p.unlocks)&&p.unlocks.includes("crew:ellen_ripley")&&!p.unlocks.includes(HUNT_UNLOCK))p={...p,unlocks:[...p.unlocks,HUNT_UNLOCK]};
  if(hadleyWin&&Array.isArray(p?.unlocks)&&!p.unlocks.includes(ENDLESS_UNLOCK))p={...p,unlocks:[...p.unlocks,ENDLESS_UNLOCK]};
  return {...p,version:PROFILE_VERSION,progression:newProgression(true)};
}
export const DOSSIER_CAP = 300;
const DOSSIER_RE = /^(enemy|weapon|evolution|place):[a-z0-9_:]{1,60}$/;

const integer = v => Number.isSafeInteger(v) && v >= 0;
export function validProfile(p) {
  return validProfileFields(p,false);
}
function validProfileFields(p,legacy) {
  if (!p || typeof p !== "object" || Array.isArray(p)) return false;
  const receipt=!legacy && Object.hasOwn(p,"expeditionSerial");
  if (receipt && (!integer(p.expeditionSerial) || p.expeditionSerial===0)) return false;
  if (Object.keys(p).filter(k=>!receipt||k!=="expeditionSerial").sort().join() !== (legacy?"bestScore,choices,credits,daily,dossiers,earned,lastRun,ranks,runs,unlocks,version":"bestScore,choices,credits,daily,dossiers,earned,lastRun,progression,ranks,runs,unlocks,version")) return false;
  if(!legacy&&!validProgression(p.progression))return false;
  if (!Array.isArray(p.dossiers) || p.dossiers.length > DOSSIER_CAP || new Set(p.dossiers).size !== p.dossiers.length || !p.dossiers.every(id => typeof id === "string" && DOSSIER_RE.test(id))) return false;
  const d = p.daily, c = p.choices;
  if (!d || typeof d !== "object" || Object.keys(d).sort().join() !== "best,date" || typeof d.date !== "string" || (d.date && !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) || !integer(d.best)) return false;
  if (!c || typeof c !== "object" || Object.keys(c).sort().join() !== "alert,difficulty,directives" || !difficultyDefinition(c.difficulty) || !Number.isSafeInteger(c.alert) || c.alert < 0 || c.alert > MAX_ALERT) return false;
  if (!Array.isArray(c.directives) || c.directives.length > MAX_DIRECTIVES || new Set(c.directives).size !== c.directives.length || !c.directives.every(id => DIRECTIVE_IDS.includes(id) && p.unlocks?.includes?.("directive:" + id))) return false;
  if (p.version !== (legacy?3:PROFILE_VERSION) || ![p.credits, p.earned, p.runs, p.bestScore].every(integer)) return false;
  if (!p.ranks || typeof p.ranks !== "object" || Object.keys(p.ranks).sort().join() !== REQUISITIONS.map(r => r.id).sort().join()) return false;
  if (!REQUISITIONS.every(r => integer(p.ranks[r.id]) && p.ranks[r.id] <= r.ranks)) return false;
  // Crédits dépensés + disponibles = gagnés : le remboursement intégral est exact (22 §10).
  if (p.credits + totalSpent(p) !== p.earned) return false;
  if (!Array.isArray(p.unlocks) || new Set(p.unlocks).size !== p.unlocks.length || !p.unlocks.every(id => UNLOCK_IDS.has(id))) return false;
  if (!START_UNLOCKS.every(id => p.unlocks.includes(id))) return false;
  if(legacy&&!p.unlocks.includes("crew:rain_carradine"))return false;
  return p.lastRun === null || typeof p.lastRun === "string" && p.lastRun.length <= 200;
}
export const totalSpent = p => REQUISITIONS.reduce((sum, r) => sum + spentOn(r.id, p.ranks[r.id]), 0);

export function canBuy(p, id) {
  const r = byId[id];
  return !!r && p.ranks[id] < r.ranks && p.credits >= rankCost(id, p.ranks[id] + 1);
}
export function buyRequisition(p, id) {
  if (!canBuy(p, id)) return false;
  p.ranks[id]++;
  p.credits -= rankCost(id, p.ranks[id]);
  return true;
}
export function refundRequisition(p, id) {
  if (!byId[id] || p.ranks[id] === 0) return false;
  p.credits += rankCost(id, p.ranks[id]);
  p.ranks[id]--;
  return true;
}
export function refundAll(p) {
  for (const r of REQUISITIONS) while (refundRequisition(p, r.id));
}

// Effets d'un profil sur une partie. Valeurs nulles hors META_MISSIONS.
export function runMeta(profile, missionId) {
  const ranks = META_MISSIONS.has(missionId) && profile ? profile.ranks : {};
  return Object.fromEntries(REQUISITIONS.map(r => [r.key, (ranks[r.id] ?? 0) * r.per]));
}
export const emptyMeta = () => runMeta(null, "");
export function validRunMeta(m) {
  if (!m || typeof m !== "object" || Array.isArray(m)) return false;
  if (Object.keys(m).sort().join() !== REQUISITIONS.map(r => r.key).sort().join()) return false;
  return REQUISITIONS.every(r => {
    const v = m[r.key], max = r.ranks * r.per;
    // revive se consomme : il peut tomber à 0 en cours de partie.
    return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max + 1e-9 && Math.abs(v / r.per - Math.round(v / r.per)) < 1e-6;
  });
}

// Indice de puissance (22 §3, plafond +35 %). Build de référence : Marine M41A contre un Guerrier (8 dégâts au contact).
// offensive = dégâts × cadence ; défense = PV effectifs (PV, blindage, relevé). Indice = moyenne géométrique.
// Rayon, XP, renouvellements et Écarter sont du confort de build : ils ne sont pas comptés.
export const REFERENCE = Object.freeze({hp: 100, contact: 8});
export function metaPower(meta) {
  const offense = (1 + meta.damage) / (1 - meta.interval);
  const defense = (REFERENCE.hp + meta.hp) / REFERENCE.hp * REFERENCE.contact / (REFERENCE.contact - meta.armor) * (1 + meta.revive * REVIVE_RATIO);
  return Math.sqrt(offense * defense);
}
export const maxMeta = () => Object.fromEntries(REQUISITIONS.map(r => [r.key, r.ranks * r.per]));

// Fin de partie : crédits, score, déblocages. Ne compte qu'une fois par partie (signature).
const legacyRunSignature = s => [s.missionId,s.seed,s.crewId,s.weaponId,s.tick,s.kills,s.state,s.rules?.daily??""].join(":");
export const runSignature = s => ["v2",legacyRunSignature(s),s.difficulty??DEFAULT_DIFFICULTY,s.rules?.alert??0,[...(s.rules?.directives??[])].sort().join(",")].join(":");
const alertOf = s => s.rules?.alert ?? 0;
const objectives = s => Number(!!s.terminal?.activated) + Number(!!s.bossDefeated);
const seconds = s => Math.floor(s.tick / 60);
export function runScore(s) {
  const score=(s.stats?.tier ?? s.kills) + objectives(s) * 500 + (s.state === "won" ? 2000 : 0) + Math.round(seconds(s) * 10 * (1 + ALERT.score * alertOf(s)));
  return Math.round(score*difficultyOf(s).score)+(s.chestRewards?.score??0);
}
import {ordresCredits} from "./survie-ordres-v143.mjs";
import {largagePaye} from "./survie-largage-v143.mjs";import {courteActive,courteSolde} from "./survie-courte-v143.mjs";import {retourneeActive,retourneeSolde} from "./carte-retournee-v144.mjs"; // v1.43, second lot
export function runCredits(s) {
  if(isEndless(s.missionId))return 0;
  // Le défi quotidien ne rapporte qu'un score (22 §1 : seed partagée, classement local).
  if ((!META_MISSIONS.has(s.missionId)&&!isHunt(s.missionId)) || s.rules?.daily) return 0;
  const base=alertCreditBase(s);
  // Convoi APC (v1.24) : crédits ×1,2 pour une partie de 40 min.
  const convoy = s.missionId === "mission_survival_apc" ? 1.2 : 1;
  const multiplier=(s.state==="won"?2:1)*convoy;
  return ordresCredits(s,Math.floor((s.state === "won" ? base * 2 : base) * (1 + ALERT.credits * alertOf(s)) * convoy+dynamicCreditUnits(s)*ALERT.credits*multiplier)+(isHunt(s.missionId)&&s.state==="won"?HUNT.victoryCredits:0)+(s.chestRewards?.credits??0)+butinCredits(s)-largagePaye(s)); // v1.43 : ordres de la Compagnie, plaques d'identité
}
const hasWeapon = (s, id) => s.weaponId === id || s.supportWeapons?.some(w => w.weaponId === id);
const weaponRank = (s, id) => s.weaponId === id ? s.p.rank : s.supportWeapons?.find(w => w.weaponId === id)?.rank ?? 0;
export function earnedUnlocks(s) {
  if(isEndless(s.missionId))return [];
  const got = [];
  if((s.chestRewards?.bosses??0)>0)got.push("success:boss_requisition");
  if((s.missionId==="mission_queen_lv426"||s.missionId==="mission_queen_operation")&&s.bossDefeated)got.push(HUNT_UNLOCK);
  if(isHunt(s.missionId)&&s.state==="won"&&s.bossDefeated)got.push(HUNT_SUCCESS);
  if(s.missionId==="mission_survival"&&s.state==="won")got.push(ENDLESS_UNLOCK);
  const metaRun = META_MISSIONS.has(s.missionId);
  if (metaRun && s.state === "won") got.push("crew:dwayne_hicks");
  if ((s.stats?.elites ?? 0) >= 15) got.push("crew:jenette_vasquez");
  if (weaponRank(s, "weapon_m56") >= 8) got.push("crew:mark_drake");
  if (s.tick >= 600 * 60 && hasWeapon(s, "weapon_motion_tracker")) got.push("crew:william_hudson");
  if ((s.missionId === "mission_queen_lv426" || s.missionId === "mission_queen_operation") && s.bossDefeated) got.push("crew:ellen_ripley");
  // v1.26 (BL-COH-41).
  const won = s.state === "won";
  if (metaRun && won && 1 + (s.supportWeapons?.length ?? 0) >= 6) got.push("crew:sergeant_apone");
  if ((s.stats?.explosive ?? 0) >= 200) got.push("crew:robert_frost");
  if ((s.stats?.healed ?? 0) >= 300) got.push("crew:cpl_dietrich");
  if ((s.stats?.crates ?? 0) >= 3) got.push("crew:lieutenant_gorman");
  // BL-LORE-05 : Ferro (F86) se débloque par un contrat de la sphère d'Aliens (1986), plus par la Route de la
  // Betty (Auriga, 2381). Un profil qui l'a déjà la conserve : l'identifiant ne change pas.
  if (s.missionId === "mission_survival_apc" && won) got.push("crew:cpl_ferro");
  if (cleanOperation(s)) got.push("crew:bishop");
  if (s.missionId === "mission_survival_f97" && won) got.push("crew:annalee_call");
  if (s.missionId === "mission_survival_c17" && won) got.push("crew:walter");
  if (s.kills >= 1500) got.push("crew:class_scout");
  if ((s.supportWeapons ?? []).some(w => w.rank >= 8)) got.push("crew:class_tech");
  // BL-LORE-20 (ORI).
  if (s.p.level >= 30) got.push("crew:carter_burke");
  if ((s.stats?.crates ?? 0) >= 5) got.push("crew:spunkmeyer");
  if (metaRun && s.tick >= 900 * 60) got.push("crew:wierzbowski");
  if ((s.stats?.eggs ?? 0) >= 25) got.push("crew:crowe");
  got.push(...archetypeUnlocks(s)); // BL-LORE-22
  if (s.p.level >= 20) got.push("weapon:weapon_m56");
  if ((s.stats?.burnedEggs ?? 0) >= 30) got.push("weapon:weapon_m240");
  if (usesDoorPressure(s.missionId) && s.sasDefense?.bestTicks===SAS_DEFENSE.ticks) got.push("weapon:weapon_sentry");
  if (s.tick >= 600 * 60) got.push("directive:silence");
  if (s.kills >= 1000) got.push("directive:munitions");
  if (got.includes("weapon:weapon_m240")) got.push("directive:flamme");
  if (got.includes("crew:dwayne_hicks")) got.push("directive:escouade");
  if ((s.stats?.eggs ?? 0) >= 50) got.push("directive:infestation");
  if ((s.missionId === "mission_survival" || s.missionId === "mission_survival_derelict" || s.missionId === "mission_survival_apc") && s.state === "won") got.push("directive:panne");
  return [...new Set(got)];
}
// Dossiers (22 §2) : premières découvertes d'ennemi, d'arme, d'évolution et de lieu.
export function runDossiers(s) {
  if(isEndless(s.missionId))return [];
  const ids = [];
  for (const type of s.stats?.kinds ?? []) ids.push("enemy:" + type);
  for (const id of [s.weaponId, ...(s.supportWeapons ?? []).map(w => w.weaponId)]) ids.push("weapon:" + id);
  if (s.evolved) ids.push("evolution:" + s.weaponId);
  for (const w of s.supportWeapons ?? []) if (w.evolved) ids.push("evolution:" + w.weaponId);
  ids.push("place:" + s.missionId);
  for (const m of s.sector?.modules ?? []) ids.push("place:module:" + m);
  for (const m of s.chamber?.modules ?? []) ids.push("place:chamber:" + m);
  return [...new Set(ids)].filter(id => DOSSIER_RE.test(id));
}
// Applique la fin de partie au profil. La mort conserve crédits et déblocages (22 §8).
export function settleRun(profile, s) {
  if (s.state !== "won" && s.state !== "dead") return null;
  const sig = runSignature(s);
  if (profile.lastRun === sig || ((s.difficulty??DEFAULT_DIFFICULTY)===DEFAULT_DIFFICULTY && profile.lastRun===legacyRunSignature(s))) return null;
  const credits = runCredits(s), score = runScore(s);
  if(courteActive(s))return courteSolde(profile,s,sig,credits,score);if(retourneeActive(s))return retourneeSolde(profile,s,sig,credits,score); // v1.43 : la Survie de 15 minutes a son bilan à part
  // Infini grants only its local score, before any direct or chained progression.
  if(isEndless(s.missionId)){
    profile.runs++;profile.bestScore=Math.max(profile.bestScore,score);profile.lastRun=sig;
    return {credits:0,score,unlocked:[],dossiers:[],daily:null};
  }
  const progress=recordProgress(profile,s);
  const earned = earnedUnlocks(s);
  // Déblocages chaînés : M240 ou Hicks obtenus plus tôt ouvrent aussi leur directive.
  if (profile.unlocks.includes("weapon:weapon_m240")) earned.push("directive:flamme");
  if (profile.unlocks.includes("crew:dwayne_hicks")) earned.push("directive:escouade");
  const unlocked = [...new Set(earned)].filter(id => !profile.unlocks.includes(id));
  const found = runDossiers(s).filter(id => !profile.dossiers.includes(id)).slice(0, DOSSIER_CAP - profile.dossiers.length);
  profile.credits += credits;
  profile.earned += credits;
  profile.unlocks.push(...unlocked);
  profile.runs++;
  profile.bestScore = Math.max(profile.bestScore, score);
  profile.lastRun = sig;
  profile.dossiers.push(...found);
  if (s.rules?.daily) profile.daily = {date: s.rules.daily, best: profile.daily.date === s.rules.daily ? Math.max(profile.daily.best, score) : score};
  return {credits, score, unlocked:[...progress.unlocked,...unlocked], dossiers: found, daily: s.rules?.daily ? profile.daily : null};
}
// v1.26 (BL-COH-06c) : Dossiers de lieux de l'Exploration libre. Ajoute seulement des identifiants
// de lieu valides : ni crédit, ni XP, ni déblocage (le mode bonus ne fait pas progresser).
export function recordPlaceDossiers(profile, ids) {
  const fresh = [...new Set(ids)].filter(id => id.startsWith("place:") && DOSSIER_RE.test(id) && !profile.dossiers.includes(id))
    .slice(0, Math.max(0, DOSSIER_CAP - profile.dossiers.length));
  profile.dossiers.push(...fresh);
  return fresh;
}
export function isUnlocked(profile, id) { return profile.unlocks.includes(id); }
// v1.25 : seuls les héros qui ont une condition de déblocage (UNLOCKS) sont verrouillés ; les classes USCM
// et synthétiques ajoutés en v1.25 n'en ont pas encore et restent disponibles d'office (158 §5).
export function crewLocked(profile, missionId, crewId) {
  if(crewId==="rain_carradine")return !rainUnlocked(profile);
  return (LOCKED_MISSIONS.has(missionId) || archetypeLockMission(crewId, missionId)) && UNLOCK_IDS.has("crew:" + crewId) && !isUnlocked(profile, "crew:" + crewId);
}
export function weaponLocked(profile, missionId, weaponId) {
  const id = "weapon:" + weaponId;
  if(hasLegacyAccess(profile,id))return false;
  return LOCKED_MISSIONS.has(missionId) && UNLOCK_IDS.has(id) && !isUnlocked(profile, id);
}

// Stockage : écriture avec copie de secours, jamais d'effacement silencieux (22 §9).
export function loadProfile(storage) {
  for (const key of [PROFILE_KEY, PROFILE_BACKUP_KEY]) {
    let raw = null;
    try { raw = storage?.getItem(key); } catch { return {profile: newProfile(), source: "indisponible"}; }
    if (raw === null || raw === undefined) continue;
    try {
      const p = migrateProfile(JSON.parse(raw));
      if (validProfile(p)) return {profile: p, source: key === PROFILE_KEY ? "profil" : "secours"};
    } catch { /* essai suivant */ }
  }
  return {profile: newProfile(), source: "nouveau"};
}
export function saveProfile(storage, profile) {
  if (!validProfile(profile)) return false;
  try {
    const previous = storage.getItem(PROFILE_KEY);
    if (previous !== null) {
      // Do not replace the only usable backup with a corrupt primary during recovery.
      let prior;
      try { prior=migrateProfile(JSON.parse(previous)); } catch { prior=null; }
      if (validProfile(prior)) {
        if ((prior.expeditionSerial??0)>(profile.expeditionSerial??0)) return false;
        storage.setItem(PROFILE_BACKUP_KEY, previous);
      }
    }
    storage.setItem(PROFILE_KEY, JSON.stringify(profile));
    return true;
  } catch { return false; }
}
