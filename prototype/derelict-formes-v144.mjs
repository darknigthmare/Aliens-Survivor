// v1.44 — Les trois formes de la Survie du Derelict (bible 181 §15, décisions 61, 62 et 64).
//
//   habillage : `?contrat=mission_survival&lieu=derelict` — la Survie de LV-426 sur le plan du Derelict (inchangée) ;
//   contrat   : `?contrat=mission_survival_derelict` — Survie du Derelict : identifiant, intitulé, briefing,
//               horde déclarée et meilleurs résultats propres ;
//   sansfin   : `?contrat=mission_survival&lieu=derelict&sansfin=1` — carte sans fin du Derelict, septième carte
//               sans fin, tenue HORS de la liste à six entrées de cartes-sans-fin-v142.mjs (son validateur reste vrai).
//
// Architecture : comme une carte sans fin enrobe une Survie de film, les formes « contrat » et « sansfin »
// ENROBENT la Survie de LV-426 jouée sur le plan du Derelict. Le moteur garde `missionId = "mission_survival"` :
// aucun registre verrouillé (data/prototype-v1xx.json, franchise-roster, film-sectors) n'est touché, aucune liste
// de contrats d'un fichier antérieur n'est modifiée. Conséquence déclarée : la forme n'est pas dans l'état de la
// partie, elle vient de l'adresse ; une sauvegarde reprise est une Survie de LV-426 sur le plan du Derelict.
//
// Aucun chiffre de règle n'est créé ici : chronologie, vagues, élites, chef et extraction sont ceux de la Survie
// de LV-426 ; la règle de paliers est REGLE_SANS_FIN, celle des six cartes sans fin. La horde déclarée est celle
// que la Survie de LV-426 fait déjà naître (types d'Aliens, 1986) : elle est vérifiée par test, pas filtrée.
// Textes originaux : aucun dialogue, aucune citation d'une œuvre. Rien ici ne tire dans le générateur de la partie.
// TOUTES LES VALEURS SONT PROVISOIRES (jamais jouées). Visuel BLOCKOUT.
// Registre : data/level-quartiers-derelict.v144.json (sections « formes », « contrat », « sans_fin »).
import {DERELICT_MISSION, DERELICT_LIEU, DERELICT_CONTRAT_ID} from "./quartiers-derelict-v144.mjs";
import {F86_TYPES, survivalEliteTimes} from "./survival.mjs";
import {REGLE_SANS_FIN, PARAMETRE_SANS_FIN, finSansFin, resultatSansFin} from "./cartes-sans-fin-v142.mjs";
import {difficultyEliteTimes} from "./difficulty.mjs";
import {FRAMES} from "./mission-frame.mjs";

export const DERELICT_FORMES = Object.freeze(["habillage", "contrat", "sansfin"]);

// ---- Contrat distinct -------------------------------------------------------------------------------------
export const DERELICT_CONTRAT = Object.freeze({
  id: DERELICT_CONTRAT_ID,
  moteur: DERELICT_CONTRAT_ID,       // décision 65 : contrat propre du moteur (horde et chiffres de mission_survival)
  lieu: DERELICT_LIEU,
  label: "Survie du Derelict (30 min)",
  cadre: "creation",
  // Horde : ce que la Survie de LV-426 fait naître, et qui convient au lieu. Sous-ensemble de F86_TYPES.
  horde: Object.freeze(["egg", "hugger", "warrior", "elite"]),
  hordeNoms: Object.freeze(["œufs", "parasites", "guerriers", "élites"]),
  chiffres: "Survie de LV-426 (mission_survival)",
  briefing: "Survie du Derelict · 30 minutes sur LV-426, du point de pose à la soute de l’épave. Activez le relais du plateau, "
    + "tenez pendant que les quartiers s’ouvrent : abords, galeries, salle du pilote, soute. L’épave est éteinte : on n’y voit "
    + "qu’à la lampe. Des œufs attendent dans la soute ; la horde compte œufs, parasites, guerriers et élites. Chef à 24:00, "
    + "extraction au point de pose à 25:00, avant la purge de 30:00. Création du jeu : plan original non fidèle, rendu BLOCKOUT, "
    + "valeurs provisoires.",
  status: "PROVISOIRE", visual: "BLOCKOUT"
});
export const derelictHordeAdmise = type => DERELICT_CONTRAT.horde.includes(type) && F86_TYPES.has(type);

// ---- Carte sans fin (septième, hors de CARTES_SANS_FIN) ---------------------------------------------------
export const DERELICT_SANS_FIN = Object.freeze({
  id: "sans_fin_derelict", mission: DERELICT_MISSION, lieu: "Derelict", source: "F79",
  classement: Object.freeze({lieu: "film", scenario: "ORI"}),
  cadre: "creation",
  regle: REGLE_SANS_FIN,             // règle de paliers des six cartes sans fin : aucun chiffre propre
  statutRegles: "tested", statutVisuel: "BLOCKOUT", valeurs: "PROVISOIRES"
});

// ---- Forme demandée par l'adresse -------------------------------------------------------------------------
const params = search => search instanceof URLSearchParams ? search : new URLSearchParams(search ?? "");
export function derelictForme(search) {
  const q = params(search);
  if (q.get("plan") === "ancien") return null;
  if (q.get("contrat") === DERELICT_CONTRAT.id) return "contrat";
  if (q.get("contrat") !== DERELICT_MISSION || q.get("lieu") !== DERELICT_LIEU) return null;
  return q.get(PARAMETRE_SANS_FIN) === "1" ? "sansfin" : "habillage";
}
export const derelictSansFinDuLien = search => derelictForme(search) === "sansfin" ? DERELICT_SANS_FIN : null;
// Contrat du moteur pour un contrat de l'adresse : l'identifiant du contrat distinct désigne la Survie de LV-426.
// Décision 65 : le contrat distinct est désormais un contrat du moteur ; l'identifiant passe tel quel.
export const derelictContratMoteur = id => id;
export const derelictLien = forme => forme === "contrat" ? "./index.html?contrat=" + DERELICT_CONTRAT.id
  : "./index.html?contrat=" + DERELICT_MISSION + "&lieu=" + DERELICT_LIEU + (forme === "sansfin" ? "&" + PARAMETRE_SANS_FIN + "=1" : "");

// ---- Lecture de la partie ---------------------------------------------------------------------------------
// Lieu d'une partie jouée sur le plan du Derelict (pour le bandeau de cadre), ou null.
export const derelictLieu = s => s?.quartiers?.lieu === DERELICT_LIEU && (s.missionId === DERELICT_MISSION || s.missionId === DERELICT_CONTRAT.id) ? DERELICT_LIEU : null;
// Intitulé et briefing du contrat distinct ; null pour les autres formes : la vue garde ceux du contrat du moteur.
export const derelictTitre = (s, forme) => forme === "contrat" && derelictLieu(s) ? DERELICT_CONTRAT.label : null;
export const derelictBriefing = forme => forme === "contrat" ? DERELICT_CONTRAT.briefing : null;

// ---- Carte sans fin : séance ------------------------------------------------------------------------------
// Même forme de séance que ouvrirSansFin (cartes-sans-fin-v142.mjs), qui refuse une variante hors de ses six
// entrées : avancerSansFin, abandonnerSansFin, guideSansFin et bilanSansFin la lisent telle quelle.
export function ouvrirDerelictSansFin(run) {
  if (!derelictLieu(run)) throw new Error("Carte sans fin du Derelict : partie sur le plan du Derelict requise");
  if (run.tick !== 0) throw new Error("Carte sans fin du Derelict : partie neuve requise");
  run.bossSpawned = true; run.bossDefeated = false;
  run.eliteMilestones = [...difficultyEliteTimes(run, survivalEliteTimes(run.missionId))];
  return {variante: DERELICT_SANS_FIN, run, alea: (run.seed ^ 0xde7e5a17) >>> 0 || 1, dernierId: run.nextId - 1,
    prochaineElite: DERELICT_SANS_FIN.regle.elitePremiere, elitesEnAttente: 0, chefEnAttente: 0, dernierChef: 0, fin: null};
}

// ---- Meilleurs résultats propres (clé de stockage à part) ---------------------------------------------------
export const DERELICT_CLE = "aliens-survivor-derelict-v144";
const entier = v => Number.isSafeInteger(v) && v >= 0;
const scoreValide = r => !!r && typeof r === "object" && !Array.isArray(r) &&
  Object.keys(r).sort().join() === "eliminations,palier,score,secondes" && Object.values(r).every(entier);
const resultatValide = r => !!r && typeof r === "object" && !Array.isArray(r) && Object.keys(r).sort().join() === "difficulte,eliminations,issue,temps" &&
  entier(r.temps) && entier(r.eliminations) && ["won", "dead"].includes(r.issue) && typeof r.difficulte === "string" && r.difficulte.length <= 32;
export function derelictMeilleurs(storage) {
  try {
    const d = JSON.parse(storage?.getItem(DERELICT_CLE) ?? "null");
    if (!d || d.version !== 1) return {version: 1, contrat: null, sansFin: null};
    return {version: 1, contrat: resultatValide(d.contrat) ? d.contrat : null, sansFin: scoreValide(d.sansFin) ? d.sansFin : null};
  } catch { return {version: 1, contrat: null, sansFin: null}; }
}
const ecrire = (storage, d) => { try { storage.setItem(DERELICT_CLE, JSON.stringify(d)); return true; } catch { return false; } };
// Ordre des résultats du contrat : une extraction réussie d'abord, puis le temps tenu, puis les éliminations.
const meilleurQue = (a, b) => !b || (a.issue === "won") !== (b.issue === "won") ? !b || a.issue === "won"
  : a.temps !== b.temps ? a.temps > b.temps : a.eliminations > b.eliminations;
// Fin d'une partie du contrat distinct : enregistre le résultat s'il bat le précédent. Renvoie le meilleur, ou null.
export function derelictEnregistrer(storage, s, forme) {
  if (forme !== "contrat" || !derelictLieu(s) || (s.state !== "won" && s.state !== "dead")) return null;
  const tous = derelictMeilleurs(storage);
  const resultat = {issue: s.state, temps: Math.floor(s.tick / 60), eliminations: s.kills | 0, difficulte: String(s.difficulty ?? "")};
  if (!meilleurQue(resultat, tous.contrat)) return tous.contrat;
  tous.contrat = resultat; ecrire(storage, tous);
  return resultat;
}
// Clôture de la carte sans fin : même retour que cloreSansFin, meilleur score tenu sous la clé du Derelict.
export function cloreDerelictSansFin(seance, storage) {
  const fin = finSansFin(seance);
  if (!fin || seance.variante !== DERELICT_SANS_FIN) throw new Error("Carte sans fin du Derelict : la partie n’est pas terminée");
  const resultat = resultatSansFin(seance), tous = derelictMeilleurs(storage), ancien = tous.sansFin;
  const record = !ancien || resultat.score > ancien.score;
  let enregistre = !record;
  if (record) { tous.sansFin = resultat; enregistre = ecrire(storage, tous); }
  return {fin, resultat, meilleur: record ? resultat : ancien, record, enregistre};
}

// ---- Cadre « Création du jeu » sur les textes de la carte sans fin ------------------------------------------
const SIMULATION = "[" + FRAMES.simulation.label + "]", CREATION = "[" + FRAMES.creation.label + "]";
const cadre = (v, texte) => v === DERELICT_SANS_FIN && typeof texte === "string" ? texte.replace(SIMULATION, CREATION) : texte;
export const derelictBilan = (v, bilan) => bilan && v === DERELICT_SANS_FIN ? {...bilan, entete: cadre(v, bilan.entete)} : bilan;
export const derelictGuide = (v, guide) => guide && v === DERELICT_SANS_FIN ? {...guide, signal: cadre(v, guide.signal)} : guide;
