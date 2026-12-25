#!/usr/bin/env python3
"""Valide le registre de la Survie sur le Derelict en quartiers v1.44 (bible 181, décisions 57 à 60 : cinq
quartiers, deux à l'extérieur et trois dans l'épave, zones qui s'ouvrent à l'heure ou par commande de sas,
descripteur de terrain sans porte, sans générateur et sans conduite).

Vérifie le schéma de data/level-quartiers-derelict.v144.json, que chaque valeur et la fiche du lieu sont celles
du code (lues en exécutant les modules), qu'aucun chiffre de règle n'est propre au module (ils sont ceux du
plan de Hadley), les statuts PROVISOIRE et BLOCKOUT, le classement de source (lieu : film ; plan intérieur et
Survie : créations du jeu), que mille graines donnent un plan qui passe le validateur (bible 181 §7 et règles
de l'épave) et que le repli déterministe le passe aussi, la forme du descripteur de terrain, que les crochets
annoncés existent et tiennent chacun sur une ligne du moteur, de la sauvegarde et de la vue, que le module ne
tire jamais dans le générateur de la partie, qu'une partie de référence, Hadley, le défi quotidien et les
autres contrats ne portent pas ce plan, et que les tests du lot existent. Aucune dépendance externe.
Ce validateur ne déclare ni équilibrage, ni performance, ni fidélité visuelle, ni essai en navigateur.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/level-quartiers-derelict.v144.json").read_text(encoding="utf8"))
IDS = ["plateau", "abords", "galeries", "pilote", "soute"]
GRAMMAIRES = ["exterieur", "exterieur", "epave", "epave", "epave"]

if data.get("version") != "1.44": errors.append("VERSION INATTENDUE")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
if data.get("browser_status") != "not_seen_in_browser": errors.append("STATUT NAVIGATEUR : rien n'a été vu en navigateur")
if data.get("performance_status") != "not_measured": errors.append("PERFORMANCE : non mesurée")
if data.get("status") != "PROVISOIRE" or data.get("visual_status") != "BLOCKOUT" or data.get("rules_status") != "tested": errors.append("STATUTS PROVISOIRE, BLOCKOUT, tested ATTENDUS")
if not (ROOT / data.get("bible", "")).is_file(): errors.append("BIBLE ABSENTE")
if [d.split(" ")[0] for d in data.get("decisions", [])] != ["57", "58", "59", "60", "61", "62", "64", "65", "66"]: errors.append("NEUF DÉCISIONS ATTENDUES (57 À 60, 61, 62, 64, 65, 66)")
for path in data.get("modules", []) + data.get("tests", []) + list(data.get("hooks", {})):
    if not (ROOT / path).is_file(): errors.append(f"FICHIER ABSENT : {path}")
if data.get("modules", [None])[0] != "prototype/quartiers-derelict-v144.mjs" or len(data.get("tests", [])) != 3 or "prototype/derelict-formes-v144.mjs" not in data.get("modules", []): errors.append("MODULES ET TROIS TESTS ATTENDUS")
if "ORIGINAUX" not in data.get("notes", "") or "aucun dialogue" not in data.get("notes", ""): errors.append("NOTES : PLANS ORIGINAUX, AUCUN DIALOGUE CITÉ")
if "quartiersDerelict" not in data.get("activation", "") or "lieu=derelict" not in data.get("activation", "") or "plan=ancien" not in data.get("activation", ""):
    errors.append("ACTIVATION : OPTION quartiersDerelict, &lieu=derelict ET &plan=ancien")

# ---- Classement de source : le lieu vient des films ; le plan intérieur et la Survie sont des créations du jeu ----
source = data.get("source", {})
if source.get("lieu", {}).get("classement") != "FILM" or not source.get("lieu", {}).get("oeuvres"): errors.append("SOURCE : LE LIEU VIENT DES FILMS")
if source.get("plan_interieur", {}).get("classement") != "ORI" or source.get("survie", {}).get("classement") != "ORI": errors.append("SOURCE : PLAN INTÉRIEUR ET SURVIE SONT DES CRÉATIONS DU JEU (ORI)")
if "inchangée" not in source.get("ennemis", {}).get("detail", ""): errors.append("SOURCE : HORDE DU CONTRAT, INCHANGÉE")

missions = data.get("missions", {})
if missions.get("contrat") != "mission_survival" or missions.get("lieu") != "derelict" or len(missions.get("unchanged", [])) < 5: errors.append("MISSIONS : CONTRAT mission_survival, LIEU derelict, CE QUI NE CHANGE PAS")
c = data.get("lieu", {})
# Correctif v1.44p : le registre est épinglé par empreinte (manifestes v1.63 à v1.69) ; les ancres corrigées
# (relais, extraction) sont déclarées à part et remplacent les siennes.
_anc = json.loads((ROOT / "data/level-quartiers-derelict-ancres.v144p.json").read_text(encoding="utf-8"))
if _anc.get("avant") != {k: c.get(k) for k in ("relais", "sortie")}: errors.append("CORRECTIF DES ANCRES : VALEURS D'AVANT")
c = {**c, **_anc.get("lieu", {})}
if (c.get("id"), c.get("lieu"), c.get("contrat"), c.get("cols"), c.get("rows")) != ("derelict", "Derelict", "mission_survival", 128, 88): errors.append("LIEU : DERELICT, 128 × 88, CONTRAT mission_survival")
if c.get("status") != "PROVISOIRE" or c.get("visual_status") != "BLOCKOUT": errors.append("LIEU : STATUTS")
qs = c.get("quartiers", [])
if [q.get("id") for q in qs] != IDS or [q.get("grammaire") for q in qs] != GRAMMAIRES: errors.append("CINQ QUARTIERS : DEUX À L'EXTÉRIEUR, TROIS DANS L'ÉPAVE")
if [q.get("eteint") for q in qs] != [False, False, True, True, True]: errors.append("NOYAU ET EXTÉRIEUR ÉCLAIRÉS, ÉPAVE ÉTEINTE")
for k, q in enumerate(qs):
    x, y, w, h = q.get("cases", [0, 0, 0, 0])
    if not q.get("nom") or not (x >= 1 and y >= 1 and x + w <= 127 and y + h <= 87): errors.append(f"{q.get('id')} : NOM OU HORS DE LA CARTE")
    for o in qs[:k]:
        a, b, e, f = o["cases"]
        if not (x >= a + e + 3 or a >= x + w + 3 or y >= b + f + 3 or b >= y + h + 3): errors.append(f"{q.get('id')} : BANDE DE MUR DE TROIS CASES AVEC {o['id']}")
sas = c.get("sas", [])
if [a.get("ouvre") for a in sas] != [i for i in IDS[1:] for _ in range(2)]: errors.append("DEUX SAS PAR QUARTIER FERMÉ")
for a in sas:
    x, y, w, h = a.get("cases", [0, 0, 0, 0])
    if [w, h] != [3, 3]: errors.append("SAS DE TROIS CASES")
    if a.get("commande") != ([x + 1, y - 2] if a.get("ouvre") == "soute" else [x - 2, y + 1]): errors.append("COMMANDE DE SAS DEUX CASES AVANT LE SAS")
if c.get("ouvertures") != {"survieMinutes": [4, 10, 16, 22]} or c.get("sortieQuartier") != "plateau": errors.append("OUVERTURES 4:00, 10:00, 16:00, 22:00 ; EXTRACTION AU POINT DE POSE")
if c.get("appui", {}).get("quartier") != "plateau": errors.append("POINT D'APPUI : LE POINT DE POSE")
# Bible 181 §23 : l'ancre d'extraction est dans le rectangle du point de pose ; §19, défaut 4 : le relais ne passe
# pas sous le HUD à l'écran de départ (1280 × 720, caméra bornée au bord de la carte ; zones du HUD de l'habillage).
ap, so, rl, de = c.get("appui", {}), c.get("sortie", [0, 0]), c.get("relais", [0, 0]), c.get("depart", [0, 0])
if not (ap.get("x", 0) <= so[0] < ap.get("x", 0) + ap.get("w", 0) and ap.get("y", 0) <= so[1] < ap.get("y", 0) + ap.get("h", 0)): errors.append("EXTRACTION DANS LE RECTANGLE DU POINT DE POSE")
ox, oy = max(0, min(128 * 32 - 1280, (de[0] + .5) * 32 - 640)), max(0, min(88 * 32 - 720, (de[1] + .5) * 32 - 360))
rx, ry = rl[0] * 32 - ox, rl[1] * 32 - oy
if (rx < 470 and ry < 160) or (rx + 32 > 1280 - 150 and ry < 145) or ry + 32 > 720 - 120 or not (0 <= rx < 1280 and 0 <= ry < 720): errors.append("RELAIS SOUS LE HUD OU HORS DE L'ÉCRAN DE DÉPART")
values = data.get("values", {})
if data.get("save", {}).get("fields") != ["quartiers"] or data.get("save", {}).get("shape", {}).get("lieu") != "derelict": errors.append("SAUVEGARDE : CHAMP quartiers, ÉTAT QUI PORTE LE LIEU")
choix = data.get("terrain", {}).get("choices", {})
if set(choix) != {"portes", "generateurs", "conduites", "cuves", "appuis", "bouches", "zones_eteintes", "acide"} or not all(choix.values()): errors.append("TERRAIN : CHAQUE CHOIX JUSTIFIÉ")
for nom in ("portes", "generateurs", "conduites"):
    if not choix.get(nom, "").startswith(("aucune", "aucun")): errors.append(f"TERRAIN : {nom} ABSENTS DU DERELICT")
validation = data.get("validation", {})
if validation.get("seeds") != 1000 or len(validation.get("checks", [])) < 6 or validation.get("fallbacks_in_1000") != 0: errors.append("VALIDATION : MILLE GRAINES, SIX CONTRÔLES AU MOINS, AUCUN REPLI")
if len(data.get("limits", [])) < 6 or not any("navigateur" in l for l in data.get("limits", [])): errors.append("LIMITES NON DÉCLARÉES")
if "aucun chiffre de règle nouveau" not in data.get("new_numbers", {}).get("rule", ""): errors.append("CHIFFRES : AUCUN CHIFFRE DE RÈGLE NOUVEAU")

# ---- Les valeurs du registre sont celles du code ; mille graines ----------------------------------------
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {QUARTIERS_DERELICT, derelictFiche, genererDerelict, derelictDeRepli, validerDerelict, quartiersDerelictParDefaut} from "./prototype/quartiers-derelict-v144.mjs";
import {QUARTIERS, sortiesDeSalle} from "./prototype/quartiers-v144.mjs";
import {derelictOeufs, OEUFS_LOIN_DES_PUITS, DERELICT_ARRIVEES_PUITS} from "./prototype/quartiers-derelict-v144.mjs";
import {DERELICT_FORMES, DERELICT_CONTRAT, DERELICT_SANS_FIN, DERELICT_CLE, derelictLien} from "./prototype/derelict-formes-v144.mjs";
import {CARTES_SANS_FIN, REGLE_SANS_FIN} from "./prototype/cartes-sans-fin-v142.mjs";
import {F86_TYPES} from "./prototype/survival.mjs";
import {MISSION_DEFS} from "./prototype/core.mjs";
let oeufsMin = Infinity, oeufsMax = 0, oeufsHors = 0, oeufsPuits = 0;
import {starterWeapon} from "./prototype/survival.mjs";
import {create, snapshot} from "./prototype/core.mjs";
let invalides = [], replis = 0, essais = 0, formes = new Set(), interdits = 0, pilote = 0;
for (let seed = 1; seed <= 1000; seed++) {
  const plan = genererDerelict(seed), v = validerDerelict(plan), T = plan.terrain;
  if (!v.ok) invalides.push([seed, v.raisons]);
  replis += plan.repli ? 1 : 0; essais = Math.max(essais, plan.essais);
  formes.add(Object.keys(T).join() + "|" + ["quartiers", "bouches", "cuves", "appuis"].map(k => Object.keys(T[k][0] ?? {}).join()).join("|"));
  if (T.portes.length || T.generateurs.length || T.conduites.length || T.cuves.some(c => c.quartier !== "plateau")) interdits++;
  if (sortiesDeSalle(plan.base, plan.pilote, plan.cols, plan.rows) !== 1) pilote++;
  const o = derelictOeufs(plan); oeufsMin = Math.min(oeufsMin, o.length); oeufsMax = Math.max(oeufsMax, o.length);
  for (const e of o) { const i = Math.floor(e.y / 32) * plan.cols + Math.floor(e.x / 32); if (!plan.base[i] || plan.zone[i] !== 5) oeufsHors++;
    if (DERELICT_ARRIVEES_PUITS.some(([px, py]) => Math.hypot(e.x / 32 - .5 - px, e.y / 32 - .5 - py) < OEUFS_LOIN_DES_PUITS)) oeufsPuits++; }
}
const m = "mission_survival", w = starterWeapon(m), reference = create(12345, w, m), sans = create(12345, w, m, undefined, {quartiersDerelict: false}), neuve = create(12345, w, m, undefined, {quartiersDerelict: true});
const hadley = create(12345, w, m, undefined, {quartiers: true});
const exclus = ["mission_survival_apc", "mission_survival_endless", "mission_extract", "mission_survival_f79", "mission_survival_p12", "mission_carte_sulaco"].map(x => create(12345, starterWeapon(x), x, undefined, {quartiersDerelict: true}).quartiers);
exclus.push(create(12345, "weapon_m41a", m, "marine", {quartiersDerelict: true, rules: {directives: [], alert: 0, daily: "2026-12-12"}}).quartiers);
const regles = ["minutes", "annonceSecondes", "commandeSecondes", "commandePortee", "essais", "casiers", "largeurPorte", "revision", "tile", "cols", "rows"];
console.log(JSON.stringify({values: QUARTIERS_DERELICT, fiche: derelictFiche(), invalides: invalides.slice(0, 3), replis, essais, formes: [...formes], interdits, pilote, repli: validerDerelict(derelictDeRepli()),
  defaut: quartiersDerelictParDefaut(), reference: reference.quartiers, referenceGrille: reference.grid.length, identique: snapshot(reference) === snapshot(sans), neuve: neuve.quartiers, neuveGrille: neuve.grid.length,
  hadley: hadley.quartiers, exclus, propres: Object.keys(QUARTIERS_DERELICT).filter(k => !["status", "visual"].includes(k) && !regles.includes(k)),
  memes: regles.every(k => JSON.stringify(QUARTIERS_DERELICT[k]) === JSON.stringify(QUARTIERS[k])),
  oeufsMin, oeufsMax, oeufsHors, oeufsPuits, loinDesPuits: OEUFS_LOIN_DES_PUITS, arriveesPuits: DERELICT_ARRIVEES_PUITS, formes3: DERELICT_FORMES, liens: Object.fromEntries(DERELICT_FORMES.map(f => [f, derelictLien(f)])), contrat: DERELICT_CONTRAT, sansFin: {...DERELICT_SANS_FIN, regle: DERELICT_SANS_FIN.regle === REGLE_SANS_FIN}, cle: DERELICT_CLE,
  six: CARTES_SANS_FIN.length, dansSix: CARTES_SANS_FIN.some(v => v.id === DERELICT_SANS_FIN.id), hordeF86: DERELICT_CONTRAT.horde.every(t => F86_TYPES.has(t)), contratMoteur: Object.hasOwn(MISSION_DEFS, DERELICT_CONTRAT.id)}));
"""], cwd=ROOT, capture_output=True, text=True)
FORME = "quartiers,portes,bouches,cuves,conduites,generateurs,appuis|id,grammaire,cases,eteint,ouvert|x,y,quartier|x,y,quartier|id,nom,x,y,w,h,socle,quartier"
total = 0
if probe.returncode != 0:
    errors.append("LES MODULES NE SE CHARGENT PAS : " + probe.stderr.strip()[-300:])
else:
    code = json.loads(probe.stdout)
    live = {k: v for k, v in code["values"].items() if k not in ("status", "visual")}
    if live != values: errors.append("VALEURS : REGISTRE ET CODE DIFFÈRENT")
    if code["values"].get("status") != "PROVISOIRE" or code["values"].get("visual") != "BLOCKOUT": errors.append("STATUTS DU CODE")
    if code["propres"] or code["memes"] is not True: errors.append("CHIFFRES : TOUTE VALEUR DE RÈGLE DOIT ÊTRE CELLE DU PLAN DE HADLEY")
    if code["fiche"] != {a: b for a, b in c.items() if a not in ("status", "visual_status")}: errors.append("FICHE DU REGISTRE ET CODE DIFFÈRENT")
    if code["invalides"]: errors.append(f"MILLE GRAINES, PLAN REFUSÉ PAR LE VALIDATEUR {code['invalides']}")
    if code["essais"] > values.get("essais", 0): errors.append("ESSAIS NON BORNÉS")
    if code["replis"] != validation.get("fallbacks_in_1000"): errors.append(f"{code['replis']} REPLIS, LE REGISTRE EN DÉCLARE {validation.get('fallbacks_in_1000')}")
    if code["repli"] != {"ok": True, "raisons": []}: errors.append(f"REPLI DÉTERMINISTE REFUSÉ PAR LE VALIDATEUR {code['repli']}")
    if code["formes"] != [FORME]: errors.append(f"DESCRIPTEUR DE TERRAIN, FORME INATTENDUE {code['formes']}")
    if code["interdits"]: errors.append("PORTE, GÉNÉRATEUR, CONDUITE OU CUVE HORS DU POINT DE POSE")
    if code["pilote"]: errors.append("LA SALLE DU PILOTE DOIT GARDER UN PASSAGE UNIQUE")
    if code["defaut"] is not False or any(e is not None and e.get("lieu") == "derelict" for e in code["exclus"]): errors.append("ACTIVATION : RIEN PAR DÉFAUT ; JAMAIS SUR UN AUTRE CONTRAT NI AU DÉFI QUOTIDIEN")
    if code["reference"] is not None or code["referenceGrille"] != 64 * 44 or code["identique"] is not True: errors.append("UNE PARTIE DE RÉFÉRENCE NE DOIT PAS PORTER CE PLAN")
    if code["hadley"] != {"revision": 1, "ouverts": [False] * 4, "tenue": [0] * 4}: errors.append("HADLEY EN QUARTIERS : ÉTAT INCHANGÉ, SANS LE CHAMP lieu")
    if code["neuve"] != {"revision": values.get("revision"), "ouverts": [False] * 4, "tenue": [0] * 4, "lieu": "derelict"} or code["neuveGrille"] != 128 * 88: errors.append("ÉTAT INITIAL DES QUARTIERS")
    total = 1000
    # ---- Décisions 61 à 64 : œufs de la soute, trois formes, contrat distinct, carte sans fin ----
    oeufs = data.get("oeufs", {})
    if oeufs.get("nombre_statut") != "provisoire, jamais joué" or oeufs.get("quartier") != "soute": errors.append("ŒUFS : NOMBRE « provisoire, jamais joué », DANS LA SOUTE")
    if not (code["oeufsMin"] == code["oeufsMax"] == oeufs.get("nombre") == c.get("oeufs", {}).get("nombre")) or code["oeufsHors"]: errors.append(f"ŒUFS : {code['oeufsMin']} À {code['oeufsMax']} POSÉS SUR MILLE GRAINES, LE REGISTRE EN DÉCLARE {oeufs.get('nombre')} ; {code['oeufsHors']} HORS DU SOL DE LA SOUTE")
    if oeufs.get("nombre") != 15: errors.append("ŒUFS : QUINZE DANS LA SOUTE (DÉCISION 66)")
    if code["oeufsPuits"] or oeufs.get("loin_des_puits") != code["loinDesPuits"] or c.get("oeufs", {}).get("arriveesPuits") != code["arriveesPuits"] or "provisoire, jamais joué" not in oeufs.get("loin_des_puits_statut", ""): errors.append(f"ŒUFS : {code['oeufsPuits']} À MOINS DE {code['loinDesPuits']} CASES DE L'ARRIVÉE D'UN PUITS SUR MILLE GRAINES, OU DISTANCE NON DÉCLARÉE")
    formes = data.get("formes", {})
    if formes.get("ids") != code["formes3"] or formes.get("liens") != code["liens"] or formes.get("cadre") != "creation": errors.append("FORMES : HABILLAGE, CONTRAT, SANS FIN ; LIENS DU CODE ; CADRE « Création du jeu »")
    ct, live = data.get("contrat", {}), code["contrat"]
    if any(ct.get(k) != live.get(k) for k in ("id", "moteur", "lieu", "label", "cadre", "horde")) or ct.get("records", {}).get("cle") != code["cle"]: errors.append("CONTRAT DISTINCT : REGISTRE ET CODE DIFFÈRENT")
    if code["hordeF86"] is not True or code["contratMoteur"] is not True or not (live.get("moteur") == live.get("id") == "mission_survival_derelict"): errors.append("CONTRAT PROPRE (DÉCISION 65) : HORDE D'ALIENS (1986), ENTRÉE mission_survival_derelict DANS MISSION_DEFS")
    if "aucun chiffre de règle" not in ct.get("chiffres", "") or not ct.get("limite"): errors.append("CONTRAT DISTINCT : AUCUN CHIFFRE DE RÈGLE, LIMITE DÉCLARÉE")
    sf = data.get("sans_fin", {})
    if sf.get("id") != code["sansFin"]["id"] or sf.get("mission") != code["sansFin"]["mission"] or code["sansFin"]["regle"] is not True: errors.append("CARTE SANS FIN : REGISTRE ET CODE DIFFÈRENT, OU RÈGLE DE PALIERS PROPRE")
    if code["six"] != 6 or code["dansSix"]: errors.append("CARTE SANS FIN : LA LISTE DE cartes-sans-fin-v142.mjs GARDE SES SIX ENTRÉES")

# ---- Crochets : présents dans les fichiers annoncés, une ligne dans le moteur, la sauvegarde et la vue ----
ATTENDUS = {"prototype/core.mjs", "prototype/save.mjs", "prototype/view.mjs", "prototype/quartiers-v144.mjs", "prototype/quartiers-art-v144.mjs", "prototype/accueil.html", "prototype/mission-frame.mjs"}
if set(data.get("hooks", {})) != ATTENDUS: errors.append("CROCHETS : FICHIERS INATTENDUS")
for path, needles in data.get("hooks", {}).items():
    text = (ROOT / path).read_text(encoding="utf8") if (ROOT / path).is_file() else ""
    for needle in needles:
        if needle not in text: errors.append(f"{path} : CROCHET ABSENT « {needle} »")
for path in ("prototype/core.mjs", "prototype/view.mjs", "prototype/save.mjs"):
    text = (ROOT / path).read_text(encoding="utf8")
    if len([l for l in text.splitlines() if re.search(r"quartiers-derelict-v144|[qQ]uartiersDerelict", l)]) != 1: errors.append(f"{path} : UNE SEULE LIGNE DE CROCHET ATTENDUE POUR LE DERELICT")

# ---- Les nouveaux identifiants ne sont dans aucun registre antérieur ; le module des formes ne tire pas ----
# data/prototype-v144-derelict.json est le registre v1.44 qui DÉCLARE le contrat propre (décision 65) : il n'est pas antérieur.
for path in [p for p in (ROOT / "data").glob("prototype-v*.json") if p.name != "prototype-v144-derelict.json"] + [ROOT / "data/content-cartes-sans-fin.v142.json", ROOT / "prototype/franchise-roster.mjs", ROOT / "prototype/film-sectors.mjs", ROOT / "prototype/cartes-sans-fin-v142.mjs"]:
    if re.search(r"mission_survival_derelict|sans_fin_derelict", path.read_text(encoding="utf8")): errors.append(f"{path.name} : REGISTRE OU MODULE ANTÉRIEUR MODIFIÉ")
formes_module = (ROOT / "prototype/derelict-formes-v144.mjs").read_text(encoding="utf8")
if re.search(r"\bs\.rng\b|\brun\.rng\b|Math\.random|Date\.now", re.sub(r"^\s*//.*$", "", formes_module, flags=re.M)): errors.append("MODULE DES FORMES : TIRAGE INTERDIT")
if "derelictOeufs" not in (ROOT / "prototype/quartiers-derelict-v144.mjs").read_text(encoding="utf8"): errors.append("MODULE : ŒUFS DE LA SOUTE ATTENDUS")

# ---- Déterminisme et contenu ----------------------------------------------------------------------------
module = (ROOT / "prototype/quartiers-derelict-v144.mjs").read_text(encoding="utf8")
if re.search(r"\bs\.rng\b|Math\.random|Date\.now|from \"\./core\.mjs\"", re.sub(r"^\s*//.*$", "", module, flags=re.M)): errors.append("MODULE : TIRAGE OU DÉPENDANCE INTERDITE")
for needle in ("PROVISOIRE", "BLOCKOUT", "ORIGINAUX", "ORI", '"epave"', "atelierDePlan(", "validerPlan(", "grilleDuPlan(", "etendreQuartiers(", "terrainOuvrirQuartier(", "etatsAtteignables(", "ouvertureTick(", "sortiesDeSalle("):
    if needle not in module: errors.append(f"MODULE : « {needle} » ATTENDU")
if "drawImage" in module: errors.append("MODULE : AUCUNE IMAGE, FORMES SIMPLES SEULEMENT")
# ---- Décision 70 : dossier de lieu, chapitre libre, défi quotidien (registre non verrouillé v1.44) -------------
camp = json.loads((ROOT / "data/prototype-v144-derelict.json").read_text(encoding="utf8")).get("campagne", {})
probe70 = subprocess.run(["node", "--input-type=module", "-e", """
import {dossierSheet, reachableDossiers} from "./prototype/dossier-sheets.mjs";
import {CHAPTERS, FREE_CHAPTERS, chapterUnlocked, missionAccess, chapterForMission} from "./prototype/progression.mjs";
import {newProfile, validProfile} from "./prototype/meta.mjs";
import {validRules, DAILY_MISSIONS, dailySeed} from "./prototype/rules.mjs";
import {create} from "./prototype/core.mjs";
const D = "mission_survival_derelict", f = dossierSheet("place:" + D), p = newProfile(), q = {directives: [], alert: 0, daily: "2026-12-13"};
const film = ["mission_survival_apc", "mission_survival_f79", "mission_survival_p12", "mission_extract"].filter(id => validRules(q, id));
console.log(JSON.stringify({dossier: {id: f.id, canon: f.canon, layout: f.layout, frame: f.frame, subject: f.subject, sourceLabel: f.sourceLabel}, texte: f.text,
  atteignable: reachableDossiers().includes(f.id), chaine: CHAPTERS.map(c => c.id), libres: FREE_CHAPTERS.map(c => ({id: c.id, label: c.label, missionId: c.missionId})),
  libre: chapterUnlocked(p, "DER") && missionAccess(p, D).allowed && chapterForMission(D) === "DER", neufValide: validProfile(p),
  quotidien: DAILY_MISSIONS, admis: validRules(q, D) && validRules(q, "mission_survival"), autres: film, plan: create(dailySeed("2026-12-13"), "weapon_m41a", D, "marine", {rules: q}).quartiers?.lieu ?? null,
  habillage: create(7, "weapon_m41a", "mission_survival", "marine", {quartiersDerelict: true, rules: q}).quartiers}));
"""], cwd=ROOT, capture_output=True, text=True, timeout=60)
if probe70.returncode: errors.append("DÉCISION 70 : SONDE EN ÉCHEC " + probe70.stderr[-800:])
else:
    c70 = json.loads(probe70.stdout)
    if camp.get("status") != "provisoire, jamais joué": errors.append("DÉCISION 70 : STATUT « provisoire, jamais joué »")
    if c70["dossier"] != camp.get("dossier") or not c70["atteignable"]: errors.append("DOSSIER DU DERELICT : REGISTRE ET CODE DIFFÈRENT, OU FICHE NON ATTEIGNABLE")
    if c70["dossier"].get("canon") != "ori" or c70["dossier"].get("frame") != "creation" or not c70["texte"].startswith("Création du jeu.") or re.search(r"[«»\"“”]", c70["texte"]): errors.append("DOSSIER DU DERELICT : CLASSÉ « Création du jeu », SANS CITATION")
    ch = camp.get("chapitre", {})
    if c70["chaine"] != ch.get("chaine") or c70["libres"] != [{k: ch.get(k) for k in ("id", "label", "missionId")}]: errors.append("CHAPITRE DU DERELICT : REGISTRE ET CODE DIFFÈRENT, OU CHAÎNE MODIFIÉE")
    if ch.get("libre") is not True or c70["libre"] is not True or c70["neufValide"] is not True: errors.append("CHAPITRE DU DERELICT : LIBRE DÈS LE DÉPART (DÉCISION 69)")
    if "aucun chiffre nouveau" not in ch.get("conditions", ""): errors.append("CHAPITRE DU DERELICT : AUCUN CHIFFRE NOUVEAU")
    dq = camp.get("defiQuotidien", {})
    if c70["quotidien"] != dq.get("missions") or c70["quotidien"][0] != "mission_survival" or not c70["admis"] or c70["autres"]: errors.append("DÉFI QUOTIDIEN : HADLEY EN TÊTE, DERELICT AJOUTÉ EN FIN, AUTRES CONTRATS REFUSÉS")
    if c70["plan"] != "derelict" or c70["habillage"] is not None: errors.append("DÉFI QUOTIDIEN : PLAN DU DERELICT SUR LE CONTRAT PROPRE, JAMAIS SUR L'HABILLAGE")

tests = "".join((ROOT / p).read_text(encoding="utf8") for p in data.get("tests", []) if (ROOT / p).is_file())
for needle in ("seed <= 1000", "derelictDeRepli()", "ancienne sauvegarde", "restoreRun(serializeRun(", "parties de référence", "snapshot(b), snapshot(a)", "assert.throws",
               "poche isolée", "sans deux sorties", "pas de chemin du noyau à l'extraction", "plan=ancien", "lieu=derelict", "ouverture des sas dans 30 s",
               "quartier ouvert non relié au noyau", "descripteur de terrain refusé", "la salle du pilote garde un passage unique", "ni porte, ni générateur, ni conduite sur le Derelict",
               "l'épave est éteinte, l'extérieur éclairé", "cuve hors du point de pose", "commande de sas hors d'un quartier précédent", "commande de sas mal placée",
               "moins de deux sas pour un quartier", "casier hors du sol de son quartier", "cinq quartiers attendus", "terrain: true", "défi quotidien", "Hadley en tête, Derelict ajouté en fin", "décision 69", "aucune citation", "doublon refusé", "Survie de quinze minutes", "œufs repérés", "derelictOeufs(", "ouvrirDerelictSansFin(", "cloreDerelictSansFin(", "derelictEnregistrer(", "Création du jeu"):
    if needle not in tests: errors.append(f"TESTS : « {needle} » NON COUVERT")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"PASS level quartiers derelict v1.44 : Survie sur le Derelict en {len(qs)} quartiers ({c['cols']} × {c['rows']}), contrat {c['contrat']}, "
      f"ouverture à {', '.join(str(m) + ':00' for m in values['minutes'])} ou par commande de sas, {total} plans valides (0 repli), "
      f"ni porte ni générateur ni conduite, épave éteinte, {data['oeufs']['nombre']} œufs dans la soute, trois formes (habillage, contrat distinct, carte sans fin hors de la liste à six), toutes valeurs PROVISOIRES ; visuel BLOCKOUT ; rien vu en navigateur")
