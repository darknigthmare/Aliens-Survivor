#!/usr/bin/env python3
"""Valide le registre du plan en quartiers v1.44 (bible 181, décisions 57 à 60 : Survie de Hadley en
cinq quartiers, zones qui s'ouvrent, descripteur de terrain).

Vérifie le schéma de data/level-quartiers.v144.json, que chaque valeur du registre est celle du code
(lue en exécutant les modules), la taille de la carte, les statuts PROVISOIRE et BLOCKOUT, que mille
graines donnent un plan qui passe le validateur de plan (bible 181 §7) et que le repli déterministe le
passe aussi, la forme du descripteur de terrain, que les crochets annoncés existent dans les fichiers du
moteur et y restent peu nombreux, que le module ne tire jamais dans le générateur de la partie, qu'une
partie de référence ne porte pas les quartiers, et que les tests du lot existent. Aucune dépendance externe.
Ce validateur ne déclare ni équilibrage, ni performance, ni fidélité visuelle, ni essai en navigateur.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/level-quartiers.v144.json").read_text(encoding="utf8"))

if data.get("version") != "1.44": errors.append("VERSION INATTENDUE")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
if data.get("browser_status") != "not_seen_in_browser": errors.append("STATUT NAVIGATEUR : rien n'a été vu en navigateur")
if data.get("performance_status") != "not_measured": errors.append("PERFORMANCE : non mesurée")
if data.get("status") != "PROVISOIRE" or data.get("visual_status") != "BLOCKOUT" or data.get("rules_status") != "tested": errors.append("STATUTS PROVISOIRE, BLOCKOUT, tested ATTENDUS")
if not (ROOT / data.get("bible", "")).is_file(): errors.append("BIBLE ABSENTE")
if len(data.get("decisions", [])) != 4: errors.append("QUATRE DÉCISIONS ATTENDUES (57 À 60)")
for path in data.get("modules", []) + data.get("tests", []) + data.get("grid_size_readers", []):
    if not (ROOT / path).is_file(): errors.append(f"FICHIER ABSENT : {path}")
if data.get("modules") != ["prototype/quartiers-v144.mjs", "prototype/grille-v144.mjs"] or len(data.get("tests", [])) != 1: errors.append("DEUX MODULES ET UN TEST ATTENDUS")

carte = data.get("map", {})
if (carte.get("cols"), carte.get("rows"), carte.get("tile")) != (128, 88, 32): errors.append("CARTE : 128 × 88 CASES DE 32 PX")
if not (carte.get("cols", 0) > carte.get("previous", {}).get("cols", 1e9) and carte.get("rows", 0) > carte.get("previous", {}).get("rows", 1e9)): errors.append("CARTE : DOIT DÉPASSER L'ANCIENNE")
quartiers = data.get("quartiers", [])
if [q.get("id") for q in quartiers] != ["operations", "habitation", "exterieur", "processeur", "ruche"]: errors.append("CINQ QUARTIERS ATTENDUS, NOYAU EN TÊTE")
if [q.get("grammar") for q in quartiers] != ["bloc", "bloc", "exterieur", "dedale", "ruche"]: errors.append("GRAMMAIRES DES QUARTIERS")
for q in quartiers:
    if q.get("status") != "PROVISOIRE" or q.get("visual_status") != "BLOCKOUT" or not q.get("name") or not q.get("role"): errors.append(f"{q.get('id')} : STATUTS, NOM OU RÔLE")
    x, y, w, h = q.get("cells", [0, 0, 0, 0])
    if not (x >= 1 and y >= 1 and x + w <= carte.get("cols", 0) - 1 and y + h <= carte.get("rows", 0) - 1): errors.append(f"{q.get('id')} : HORS DE LA CARTE")
values = data.get("values", {})
if values.get("minutes") != [4, 10, 16, 22] or values.get("annonceSecondes") != 30 or values.get("commandeSecondes") != 3: errors.append("OUVERTURE : 4:00, 10:00, 16:00, 22:00, ANNONCE 30 S, COMMANDE 3 S")
if [q.get("opens") for q in quartiers[1:]] != [f"{m}:00" for m in values.get("minutes", [])]: errors.append("QUARTIERS : MINUTES D'OUVERTURE")
sas = data.get("sas", [])
if {a.get("opens") for a in sas} != {"habitation", "exterieur", "processeur", "ruche"}: errors.append("SAS : CHAQUE QUARTIER HORS NOYAU A UN SAS")
if data.get("save", {}).get("fields") != ["quartiers"]: errors.append("SAUVEGARDE : CHAMP quartiers")
if data.get("validation", {}).get("seeds") != 1000 or len(data.get("validation", {}).get("checks", [])) < 5: errors.append("VALIDATION : MILLE GRAINES, CINQ CONTRÔLES AU MOINS")
if "descripteur seulement" not in data.get("terrain", {}).get("status", ""): errors.append("TERRAIN : LE LOT NE DOIT DÉCLARER QUE LE DESCRIPTEUR")
if len(data.get("limits", [])) < 6: errors.append("LIMITES NON DÉCLARÉES")

# ---- Les valeurs du registre sont celles du code ; mille graines ----------------------------------------
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {QUARTIERS, QUARTIER_DEFS, QUARTIER_IDS, SAS_DEFS, genererPlan, planDeRepli, validerPlan, quartiersParDefaut, quartiersAdmis, etatsAtteignables, quartiersTerrain} from "./prototype/quartiers-v144.mjs";
import {GRILLE_BASE, GRILLE_QUARTIERS} from "./prototype/grille-v144.mjs";
import {create, COLS, ROWS, TILE} from "./prototype/core.mjs";
let invalides = [], replis = 0, essais = 0, formes = new Set(), etats = 0, ruche = 0, largeurs = new Set();
for (let seed = 1; seed <= 1000; seed++) {
  const plan = genererPlan(seed), v = validerPlan(plan);
  if (!v.ok) invalides.push([seed, v.raisons]);
  replis += plan.repli ? 1 : 0; essais = Math.max(essais, plan.essais);
  formes.add(Object.keys(plan.terrain).join() + "|" + ["quartiers", "portes", "bouches", "cuves", "conduites", "generateurs", "appuis"].map(k => Object.keys(plan.terrain[k][0] ?? {}).join()).join("|"));
  if (seed <= 20) etats = Math.max(etats, etatsAtteignables(plan).size);
  const r = plan.terrain.quartiers[4];
  if (r.id !== "ruche" || r.eteint !== true || plan.terrain.portes.some(p => p.quartier === "ruche") || plan.terrain.generateurs.some(g => g.quartier === "ruche")) ruche++;
  for (const p of plan.terrain.portes) largeurs.add(p.largeur);
}
const reference = create(12345, "weapon_m41a", "mission_survival"), neuve = create(12345, "weapon_m41a", "mission_survival", undefined, {quartiers: true});
console.log(JSON.stringify({values: QUARTIERS, defs: QUARTIER_DEFS.map(q => [q.id, q.nom, q.grammaire, q.cases]), sas: SAS_DEFS.map(a => [QUARTIER_IDS[a.quartier], a.cases, a.commande]),
  invalides: invalides.slice(0, 5), replis, essais, ruche, largeurs: [...largeurs], formes: [...formes], etats, repli: validerPlan(planDeRepli()), defaut: quartiersParDefaut(),
  reference: reference.quartiers, referenceGrille: reference.grid.length, neuve: neuve.quartiers, neuveGrille: neuve.grid.length, terrain: Object.keys(quartiersTerrain(neuve)),
  base: [GRILLE_BASE.COLS, GRILLE_BASE.ROWS, COLS, ROWS, TILE], grande: [GRILLE_QUARTIERS.COLS, GRILLE_QUARTIERS.ROWS],
  admis: quartiersAdmis("mission_survival"), exclus: ["mission_survival_apc", "mission_survival_endless", "mission_extract", "mission_survival_f79"].some(m => quartiersAdmis(m)) || quartiersAdmis("mission_survival", {daily: "2026-12-12"})}));
"""], cwd=ROOT, capture_output=True, text=True)
FORME = "quartiers,portes,bouches,cuves,conduites,generateurs,appuis|id,grammaire,cases,eteint,ouvert|x,y,axe,quartier,largeur|x,y,quartier|x,y,quartier|x,y,dx,dy,quartier|x,y,quartier|id,nom,x,y,w,h,socle,quartier"
if probe.returncode != 0:
    errors.append("LES MODULES NE SE CHARGENT PAS : " + probe.stderr.strip()[-300:])
else:
    code = json.loads(probe.stdout)
    live = {k: v for k, v in code["values"].items() if k not in ("status", "visual")}
    if live != values: errors.append("VALEURS : REGISTRE ET CODE DIFFÈRENT")
    if code["values"].get("status") != "PROVISOIRE" or code["values"].get("visual") != "BLOCKOUT": errors.append("STATUTS DU CODE")
    if code["defs"] != [[q["id"], q["name"], q["grammar"], q["cells"]] for q in quartiers]: errors.append("QUARTIERS : REGISTRE ET CODE DIFFÈRENT")
    if code["sas"] != [[a["opens"], a["cells"], a["command"]] for a in sas]: errors.append("SAS : REGISTRE ET CODE DIFFÈRENT")
    if code["grande"] != [carte.get("cols"), carte.get("rows")] or code["base"] != [64, 44, 64, 44, 32] or [values.get("cols"), values.get("rows"), values.get("tile")] != [128, 88, 32]: errors.append("TAILLES DE GRILLE")
    if code["invalides"]: errors.append(f"MILLE GRAINES : PLAN REFUSÉ PAR LE VALIDATEUR {code['invalides']}")
    if code["essais"] > values.get("essais", 0): errors.append("MILLE GRAINES : ESSAIS NON BORNÉS")
    if code["replis"] != data["validation"].get("fallbacks_in_1000"): errors.append(f"MILLE GRAINES : {code['replis']} REPLIS, LE REGISTRE EN DÉCLARE {data['validation'].get('fallbacks_in_1000')}")
    if code["repli"] != {"ok": True, "raisons": []}: errors.append("REPLI DÉTERMINISTE : REFUSÉ PAR LE VALIDATEUR")
    if code["formes"] != [FORME]: errors.append(f"DESCRIPTEUR DE TERRAIN : FORME INATTENDUE {code['formes']}")
    if code["terrain"] != FORME.split("|")[0].split(","): errors.append("DESCRIPTEUR DE TERRAIN DE LA PARTIE")
    if code["ruche"]: errors.append(f"RUCHE : NI PORTE, NI GÉNÉRATEUR, TOUJOURS ÉTEINTE ({code['ruche']} GRAINES EN DÉFAUT)")
    if code["largeurs"] != [values.get("largeurPorte")]: errors.append(f"PORTES : LARGEUR DES PASSAGES ATTENDUE {code['largeurs']}")
    if code["etats"] < 5: errors.append("ÉTATS D'OUVERTURE : MOINS DE CINQ ÉTATS ATTEIGNABLES")
    if code["defaut"] is not False or code["reference"] is not None or code["referenceGrille"] != 64 * 44: errors.append("ACTIVATION : UNE PARTIE DE RÉFÉRENCE NE DOIT PAS PORTER LES QUARTIERS")
    if code["neuve"] != {"revision": values.get("revision"), "ouverts": [False] * 4, "tenue": [0] * 4} or code["neuveGrille"] != 128 * 88: errors.append("CRÉATION : ÉTAT INITIAL DES QUARTIERS")
    if not code["admis"] or code["exclus"]: errors.append("CONTRATS : SURVIE DE HADLEY SEULEMENT, HORS DÉFI QUOTIDIEN")

# ---- Crochets : présents, peu nombreux, dans les fichiers annoncés --------------------------------------
NAMES = re.compile(r"quartiers[A-Z]\w+|Quartiers?\w*|\.quartiers\b|quartiers-v144|grille-v144|grilleDe|colonnesDe")
LIMITES = {"prototype/core.mjs": 15, "prototype/save.mjs": 4, "prototype/view.mjs": 7}
ARCHITECTURE_V163_HOOK = "dessinerArchitectureQuartiers(ctx,s,(y,draw)=>terrainActors.push({y,draw}),{x:ox,y:oy,w:W,h:worldHeight});"
GARNITURE_V181_HOOK = "if(s.quartiers)dessinerGarnitureQuartiers(target,s,bounds); // v1.81 : engins, mobilier et traces au sol"
EXACT_HOOKS = (("V163", "dessinerArchitectureQuartiers", ARCHITECTURE_V163_HOOK), ("V181", "dessinerGarnitureQuartiers", GARNITURE_V181_HOOK))


def hook_errors(path, text):
    """Keep the V144 budget; admit at most the exact separate V163 and V181 draw calls."""
    issues = []
    lines = [line for line in text.splitlines() if NAMES.search(line)]
    if path == "prototype/view.mjs":
        for version, name, hook in EXACT_HOOKS:
            approved = [line for line in lines if line.strip() == hook]
            calls = len(re.findall(rf"\b{name}\s*\(", text))
            if calls > 1 or calls != len(approved):
                issues.append(f"{path} : CROCHET {version} UNIQUE ET EXACT ATTENDU ({calls} APPEL(S), {len(approved)} LIGNE(S) EXACTE(S))")
            lines = [line for line in lines if line.strip() != hook]
    if len(lines) > LIMITES.get(path, 0):
        issues.append(f"{path} : {len(lines)} LIGNES DE CROCHET ({LIMITES.get(path, 0)} AU PLUS)")
    return issues


if set(data.get("hooks", {})) != set(LIMITES): errors.append("CROCHETS : FICHIERS INATTENDUS")
for path, needles in data.get("hooks", {}).items():
    text = (ROOT / path).read_text(encoding="utf8")
    for needle in needles:
        if needle not in text: errors.append(f"{path} : CROCHET ABSENT « {needle} »")
    errors.extend(hook_errors(path, text))
for path in data.get("grid_size_readers", []):
    text = (ROOT / path).read_text(encoding="utf8")
    if "grille-v144.mjs" not in text: errors.append(f"{path} : NE LIT PAS LA TAILLE DE GRILLE")
    if "quartiers-v144" in text: errors.append(f"{path} : NE DOIT DÉPENDRE QUE DE grille-v144.mjs")

# ---- Déterminisme et contenu ----------------------------------------------------------------------------
for path in data.get("modules", []):
    text = (ROOT / path).read_text(encoding="utf8")
    if re.search(r"\bs\.rng\b|Math\.random|Date\.now|from \"\./core\.mjs\"", re.sub(r"^\s*//.*$", "", text, flags=re.M)):
        errors.append(f"{path} : TIRAGE OU DÉPENDANCE INTERDITE")
    if "PROVISOIRE" not in text: errors.append(f"{path} : MENTION PROVISOIRE ATTENDUE")
    if "drawImage" in text: errors.append(f"{path} : AUCUNE IMAGE, FORMES SIMPLES SEULEMENT")
module = (ROOT / "prototype/quartiers-v144.mjs").read_text(encoding="utf8")
if "BLOCKOUT" not in module or "ORIGINAL" not in module: errors.append("MODULE : MENTIONS BLOCKOUT ET PLAN ORIGINAL ATTENDUES")
if (ROOT / "prototype/grille-v144.mjs").read_text(encoding="utf8").count("import ") != 0: errors.append("grille-v144.mjs NE DOIT RIEN IMPORTER")
tests = "".join((ROOT / p).read_text(encoding="utf8") for p in data.get("tests", []) if (ROOT / p).is_file())
for needle in ("seed <= 1000", "planDeRepli()", "ancienne sauvegarde", "restoreRun(serializeRun(", "parties de référence", "snapshot(b), snapshot(a)", "assert.throws",
               "cul-de-sac de plus de huit cases", "poche isolée", "sans deux sorties", "pas de chemin du noyau à l'extraction", "plan=ancien", "ouverture du sas dans 30 s", "divisées par deux",
               "la ruche est toujours éteinte", "porte sans la largeur du passage", "descripteur de terrain refusé"):
    if needle not in tests: errors.append(f"TESTS : « {needle} » NON COUVERT")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"PASS level quartiers v1.44 : carte {carte['cols']} × {carte['rows']}, {len(quartiers)} quartiers, {len(sas)} sas, ouverture à {', '.join(str(m) + ':00' for m in values['minutes'])}, "
      f"1 000 graines valides ({code['replis']} repli), toutes valeurs PROVISOIRES ; visuel BLOCKOUT ; rien vu en navigateur")
