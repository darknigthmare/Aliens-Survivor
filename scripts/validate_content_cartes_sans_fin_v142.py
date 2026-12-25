#!/usr/bin/env python3
"""BL-LORE-23 — valide le registre des cartes sans fin (v1.42). Sans dépendance externe.

Contrôle le schéma, l'unicité des identifiants, les statuts, la règle de montée et la présence
de chaque variante dans le code, le test et l'accueil. Ne déclare aucune fidélité visuelle.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRE = ROOT / "data/content-cartes-sans-fin.v142.json"
errors = []


def fail(message):
    errors.append(message)


def texte(path):
    try:
        return (ROOT / path).read_text(encoding="utf8")
    except OSError as exc:
        fail(f"FICHIER ILLISIBLE {path}: {exc}")
        return ""


try:
    doc = json.loads(REGISTRE.read_text(encoding="utf8"))
except (OSError, json.JSONDecodeError) as exc:
    print("FAIL registre illisible : " + str(exc))
    sys.exit(1)

RACINE = {"version", "ticket", "date", "source", "portee", "valeurs", "module", "tests", "validateur", "lancement",
          "stockage", "recompenses", "finDePartie", "victoire", "regleDeMontee", "limites", "variantes"}
VARIANTE = {"id", "mission", "lieu", "libelleLieu", "source", "classement", "cadre", "regle", "statutRegles",
            "statutVisuel", "valeurs"}
REGLE = {"palierSecondes", "plafondBase", "plafondPas", "plafondMoteur", "cadenceBase", "cadencePas", "cadenceMax",
         "rampeDepart", "rampeSecondesParTick", "rampeSocle", "intervalleMin", "robustessePas", "elitePremiere",
         "eliteBase", "elitePas", "eliteMin", "eliteGroupeMax", "eliteGroupePaliers", "elitePvBase", "elitePvPas",
         "elitePvMax", "chefTousLesPaliers", "chefPv", "pointsParSeconde", "pointsParElimination"}
SOURCES = {"F79", "F92", "F97", "P12", "C17", "F24"}

if set(doc) != RACINE:
    fail("SCHEMA RACINE: " + ", ".join(sorted(set(doc) ^ RACINE)))
if doc.get("version") != "v1.42" or doc.get("ticket") != "BL-LORE-23":
    fail("VERSION OU TICKET")
if doc.get("valeurs") != "PROVISOIRES":
    fail("VALEURS NON MARQUEES PROVISOIRES")
if doc.get("victoire") is not False or doc.get("finDePartie") != ["mort", "abandon"]:
    fail("FIN DE PARTIE: ni victoire, ni autre issue que mort ou abandon")
recompenses = doc.get("recompenses", {})
if recompenses.get("score") is not True or any(recompenses.get(k) is not False for k in ("credits", "deblocages", "dossiers", "progression")):
    fail("RECOMPENSES: score uniquement")
for cle in ("module", "tests", "validateur"):
    if not isinstance(doc.get(cle), str) or not (ROOT / doc.get(cle, "")).is_file():
        fail(f"FICHIER DECLARE ABSENT: {cle}")

module = texte(doc.get("module", "prototype/cartes-sans-fin-v142.mjs"))
tests = texte(doc.get("tests", "prototype/cartes-sans-fin-v142.test.mjs"))
vue = texte("prototype/view.mjs")
accueil = texte("prototype/accueil.html")
roster = texte("prototype/franchise-roster.mjs")
missions_film = set(re.findall(r"^\s*(mission_survival_[a-z]\d\d): \{film:", roster, re.M))

variantes = doc.get("variantes")
if not isinstance(variantes, list) or not variantes:
    fail("AUCUNE VARIANTE")
    variantes = []
ids = [v.get("id") for v in variantes if isinstance(v, dict)]
if len(set(ids)) != len(ids):
    fail("IDENTIFIANTS EN DOUBLE")
missions = [v.get("mission") for v in variantes if isinstance(v, dict)]
if len(set(missions)) != len(missions):
    fail("LIEU REUTILISE DEUX FOIS")
if missions_film and set(missions) != missions_film:
    fail("COUVERTURE: une variante par Survie de film attendue, écart " + ", ".join(sorted(set(missions) ^ missions_film)))

debut = accueil.find('id="cartes-sans-fin"')
liste = accueil[debut:accueil.find("</ul>", debut)] if debut >= 0 else ""
if not liste:
    fail("ACCUEIL: liste cartes-sans-fin absente")

for v in variantes:
    if not isinstance(v, dict) or set(v) != VARIANTE:
        fail("SCHEMA VARIANTE: " + str(v.get("id") if isinstance(v, dict) else v))
        continue
    vid = v["id"]
    if not re.fullmatch(r"sans_fin_[a-z]\d\d", vid):
        fail(f"{vid}: identifiant mal formé")
    if not re.fullmatch(r"mission_survival_[a-z]\d\d", v["mission"]) or vid[len("sans_fin_"):] != v["mission"][len("mission_survival_"):]:
        fail(f"{vid}: mission incohérente")
    if v["source"] not in SOURCES or v["source"].lower() != vid[len("sans_fin_"):]:
        fail(f"{vid}: source inconnue ou incohérente")
    if not isinstance(v["lieu"], str) or not v["lieu"].strip() or v["lieu"] not in v["libelleLieu"]:
        fail(f"{vid}: lieu")
    if v["classement"] != {"lieu": "film", "scenario": "ORI"}:
        fail(f"{vid}: classement (lieu : film ; scénario : ORI)")
    if v["cadre"] != "simulation":
        fail(f"{vid}: cadre de mission")
    if v["statutRegles"] not in ("coded", "tested"):
        fail(f"{vid}: statut de règles")
    if v["statutRegles"] == "tested" and "CARTES_SANS_FIN" not in tests:
        fail(f"{vid}: déclaré tested sans test qui parcourt le registre")
    if v["statutVisuel"] != "BLOCKOUT":
        fail(f"{vid}: statut visuel")
    if v["valeurs"] != "PROVISOIRES":
        fail(f"{vid}: valeurs non marquées PROVISOIRES")
    regle = v["regle"]
    if not isinstance(regle, dict) or set(regle) != REGLE:
        fail(f"{vid}: schéma de la règle de montée")
        continue
    if any(isinstance(x, bool) or not isinstance(x, (int, float)) or x <= 0 for x in regle.values()):
        fail(f"{vid}: la règle n'admet que des nombres strictement positifs")
        continue
    if not (regle["plafondBase"] <= regle["plafondMoteur"] and regle["cadenceBase"] <= regle["cadenceMax"]
            and regle["eliteMin"] <= regle["eliteBase"] and regle["elitePvBase"] <= regle["elitePvMax"]
            and regle["intervalleMin"] <= regle["rampeSocle"] <= regle["rampeDepart"]):
        fail(f"{vid}: bornes de la règle incohérentes")
    # Présence dans le code et à l'accueil.
    if not re.search(r'variante\("%s", "%s", ' % (re.escape(vid), re.escape(v["mission"])), module):
        fail(f"{vid}: absente du module")
    lien = f'data-sans-fin="{vid}" href="./index.html?contrat={v["mission"]}&amp;sansfin=1"'
    if lien not in liste:
        fail(f"{vid}: lien absent de l'accueil")
    if missions_film and v["mission"] not in missions_film:
        fail(f"{vid}: mission inconnue du moteur")

for nom in ("carteDuLien", "ouvrirSansFin", "avancerSansFin", "abandonnerSansFin", "cloreSansFin"):
    if nom not in vue:
        fail(f"VUE: {nom} non branché")
if len(re.findall(r'^\s*variante\("', module, re.M)) != len(variantes):
    fail("MODULE: nombre de variantes différent du registre")
cle = doc.get("stockage", {}).get("cle")
if not cle or f'"{cle}"' not in module:
    fail("STOCKAGE: clé absente du module")
if re.search(r"1\s*:\s*1|fid[èe]le", json.dumps(doc, ensure_ascii=False).replace("aucune fidélité", ""), re.I):
    fail("FIDELITE VISUELLE REVENDIQUEE")

if errors:
    print("\n".join("FAIL " + e for e in errors))
    sys.exit(1)
print(f"PASS cartes sans fin v1.42 : {len(variantes)} variantes, règle de montée et branchement vérifiés")
