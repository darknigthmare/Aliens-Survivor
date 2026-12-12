#!/usr/bin/env python3
"""Valide le registre du terrain utilisable v1.44 (bible 181 §5, décision 59 : porte à sceller, bouche à
souder, flaque d'acide, jet de vapeur, cuve inflammable, zone éteinte, générateur, point d'appui).

Vérifie le schéma de data/level-terrain.v144.json, que chaque valeur du registre est celle du code (lue
en exécutant le module), les statuts PROVISOIRE et BLOCKOUT, qu'une partie de référence ne porte pas le
terrain, que les crochets annoncés existent dans les fichiers du moteur et y restent peu nombreux, que
le module ne tire jamais dans le générateur de la partie et ne dépend pas du moteur, et que les tests
existent. Aucune dépendance externe.
Ce validateur ne déclare ni équilibrage, ni fidélité visuelle, ni essai en navigateur.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/level-terrain.v144.json").read_text(encoding="utf8"))

if data.get("version") != "1.44": errors.append("VERSION INATTENDUE")
if data.get("decision") != 59: errors.append("DÉCISION 59 ATTENDUE")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
if data.get("browser_status") != "not_seen_in_browser": errors.append("STATUT NAVIGATEUR : rien n'a été vu en navigateur")
if not (ROOT / data.get("bible", "")).is_file(): errors.append("BIBLE ABSENTE")
elif "Décision 59 : terrain utilisable" not in (ROOT / data["bible"]).read_text(encoding="utf8"): errors.append("BIBLE : DÉCISION 59 INTROUVABLE")
for path in data.get("modules", []) + data.get("tests", []):
    if not (ROOT / path).is_file(): errors.append(f"FICHIER ABSENT : {path}")
if len(data.get("modules", [])) != 1 or len(data.get("tests", [])) != 1: errors.append("UN MODULE ET UN TEST ATTENDUS")

IDS = ["porte", "bouche", "flaque", "vapeur", "cuve", "obscurite", "generateur", "appui"]
elements = data.get("elements", [])
if [e.get("id") for e in elements] != IDS: errors.append("ÉLÉMENTS : " + ", ".join(IDS) + " ATTENDUS")
for e in elements:
    nom = e.get("id")
    if e.get("status") != "PROVISOIRE": errors.append(f"{nom} : STATUT DOIT ÊTRE PROVISOIRE")
    if e.get("visual_status") != "BLOCKOUT": errors.append(f"{nom} : VISUEL DOIT ÊTRE BLOCKOUT")
    if e.get("rules_status") != "tested": errors.append(f"{nom} : STATUT DE RÈGLES INATTENDU")
    if not e.get("name") or not e.get("rule") or not e.get("limit"): errors.append(f"{nom} : NOM, RÈGLE OU LIMITE ABSENTS")
    if not isinstance(e.get("values"), dict) or not e["values"]: errors.append(f"{nom} : VALEURS ABSENTES")
derive = data.get("derive", {})
if not derive.get("rule") or not isinstance(derive.get("values"), dict): errors.append("DESCRIPTEUR DÉRIVÉ : RÈGLE ET VALEURS ATTENDUES")
if len(data.get("descriptor", {}).get("conventions", [])) < 6 or "quartiers" not in data.get("descriptor", {}).get("shape", ""):
    errors.append("DESCRIPTEUR : FORME ET CONVENTIONS ATTENDUES")

registre = {}
for bloc in [e.get("values", {}) for e in elements] + [derive.get("values", {})]:
    for k, v in (bloc or {}).items():
        if k in registre: errors.append(f"VALEUR EN DOUBLE : {k}")
        registre[k] = v
for k, v in registre.items():
    if k != "key" and not (isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0): errors.append(f"VALEUR NON POSITIVE : {k}")

# ---- Les valeurs du registre sont celles du code --------------------------------------------------------
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {TERRAIN, TERRAIN_BORNES, GRAMMAIRES, terrainAdmis, terrainParDefaut} from "./prototype/terrain-v144.mjs";
import {FILM_MISSIONS} from "./prototype/franchise-roster.mjs";
import {create} from "./prototype/core.mjs";
const actif = create(12345, "weapon_m41a", "mission_survival", undefined, {terrain: true});
console.log(JSON.stringify({terrain: TERRAIN, bornes: TERRAIN_BORNES, grammaires: GRAMMAIRES, defaut: terrainParDefaut(),
  reference: create(12345, "weapon_m41a", "mission_survival").terrain, champs: Object.keys(actif.terrain).sort(),
  rng: actif.rng === create(12345, "weapon_m41a", "mission_survival").rng, noyau: actif.terrain.quartiers[0].eteint,
  admis: ["mission_survival", ...FILM_MISSIONS].every(m => terrainAdmis(m)),
  exclus: ["mission_survival_apc", "mission_survival_endless", "mission_extract"].some(m => terrainAdmis(m)) || terrainAdmis("mission_survival", {daily: "2026-12-12"})}));
"""], cwd=ROOT, capture_output=True, text=True)
if probe.returncode != 0:
    errors.append("LE MODULE NE SE CHARGE PAS : " + probe.stderr.strip()[-300:])
else:
    code = json.loads(probe.stdout)
    live = {k: v for k, v in code["terrain"].items() if k not in ("status", "visual")}
    if live != registre: errors.append("REGISTRE ET CODE DIFFÈRENT : " + ", ".join(sorted(set(live) ^ set(registre)) or sorted(k for k in live if live[k] != registre.get(k))))
    if code["terrain"].get("status") != "PROVISOIRE" or code["terrain"].get("visual") != "BLOCKOUT": errors.append("STATUTS DU CODE")
    if code["bornes"] != data.get("bornes"): errors.append("BORNES : REGISTRE ET CODE DIFFÈRENT")
    if code["grammaires"] != data.get("grammaires"): errors.append("GRAMMAIRES : REGISTRE ET CODE DIFFÈRENT")
    if code["defaut"] is not None or code["reference"] is not None: errors.append("ACTIVATION : UNE PARTIE DE RÉFÉRENCE NE DOIT PAS PORTER LE TERRAIN")
    if not code["rng"]: errors.append("DÉTERMINISME : LA CRÉATION DU TERRAIN TOUCHE AU GÉNÉRATEUR DE LA PARTIE")
    if code["noyau"] is not False: errors.append("NOYAU : DOIT ÊTRE ÉCLAIRÉ")
    if not code["admis"] or code["exclus"]: errors.append("CONTRATS : SURVIE DE HADLEY ET SURVIES DE FILM SEULEMENT, HORS DÉFI QUOTIDIEN")
    if len(code["champs"]) != 10 or "rng" not in code["champs"]: errors.append("ÉTAT : DIX CHAMPS ATTENDUS, DONT LE GÉNÉRATEUR DÉRIVÉ")
    t = live
    if t.get("key") in ("g", "l", "e", "f", "r", "v", "h", "p"): errors.append("TOUCHE DÉJÀ PRISE PAR LA VUE")
    if not 0 < t.get("flaqueChance", 0) < 1: errors.append("FLAQUE : PROBABILITÉ ENTRE 0 ET 1")
    if t.get("porteDelaiTicks", 0) <= 0 or t.get("porteTenueTicks", 0) <= t.get("portePv", 0) / max(1, t.get("portePressionMax", 1)): errors.append("PORTE : DÉLAI ET TENUE INCOHÉRENTS")
    if t.get("soclePortee", 0) <= 300: errors.append("POINT D'APPUI : LA PORTÉE SUR SOCLE DOIT DÉPASSER 300")

# ---- Crochets : présents, peu nombreux, dans les fichiers annoncés --------------------------------------
NAMES = re.compile(r"\bterrain(?:Creer|Murs|Approche|Mort|Impact|Step|Valide|Entree)\b|activerTerrainVue|dessinerTerrain\w*|boucheSoudee|terrain-v144")
LIMITES = {"prototype/core.mjs": 9, "prototype/save.mjs": 2, "prototype/view.mjs": 5}
if set(data.get("hooks", {})) != set(LIMITES): errors.append("CROCHETS : FICHIERS INATTENDUS")
for path, needles in data.get("hooks", {}).items():
    text = (ROOT / path).read_text(encoding="utf8")
    for needle in needles:
        if needle not in text: errors.append(f"{path} : CROCHET ABSENT « {needle} »")
    lines = [l for l in text.splitlines() if NAMES.search(l)]
    if len(lines) > LIMITES.get(path, 0): errors.append(f"{path} : {len(lines)} LIGNES DE CROCHET ({LIMITES.get(path, 0)} AU PLUS)")
    # Hors de sa ligne d'import, chaque appel du moteur est gardé par s.terrain ou affecte s.terrain.
    if path == "prototype/core.mjs":
        for l in lines:
            if "import " not in l and "s.terrain" not in l: errors.append("core.mjs : CROCHET NON GARDÉ PAR s.terrain : " + l.strip()[:80])

# ---- Déterminisme et contenu ----------------------------------------------------------------------------
for path in data.get("modules", []):
    text = (ROOT / path).read_text(encoding="utf8")
    if re.search(r"\bs\.rng\b|Math\.random|Date\.now|from \"\./core\.mjs\"", re.sub(r"^\s*//.*$", "", text, flags=re.M)):
        errors.append(f"{path} : TIRAGE OU DÉPENDANCE INTERDITE")
    if "PROVISOIRE" not in text or "BLOCKOUT" not in text: errors.append(f"{path} : MENTIONS PROVISOIRE ET BLOCKOUT ATTENDUES")
    if "drawImage" in text: errors.append(f"{path} : AUCUNE IMAGE, FORMES SIMPLES SEULEMENT")
if data.get("save", {}).get("fields") != ["terrain"]: errors.append("SAUVEGARDE : CHAMP terrain")
tests = "".join((ROOT / p).read_text(encoding="utf8") for p in data.get("tests", []) if (ROOT / p).is_file())
for needle in ("parties de référence", "i < 600", "snapshot(c), snapshot(a)", "Ancienne sauvegarde", "restoreRun(serializeRun(", "assert.throws",
               "aucune issue ne resterait", "une bouche doit rester ouverte", "jamais sur un sas", "Une seule explosion", "le noyau est éclairé",
               "sentinelles fixes", "tire plus loin", "terrainDepuisGrille"):
    if needle not in tests: errors.append(f"TESTS : « {needle} » NON COUVERT")
if len(data.get("limits", [])) < 6: errors.append("LIMITES NON DÉCLARÉES")
if not any("navigateur" in l for l in data.get("limits", [])): errors.append("LIMITES : L'ABSENCE D'ESSAI EN NAVIGATEUR DOIT ÊTRE DITE")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"PASS level terrain v1.44 : {len(elements)} éléments de terrain utilisable, touche {registre['key'].upper()}, toutes valeurs PROVISOIRES ; visuel BLOCKOUT ; rien vu en navigateur")
