#!/usr/bin/env python3
"""Valide le registre des mécaniques de Survie v1.43 (bible 179 §6 : casiers à butin, purge, mitraillage).

Vérifie le schéma de data/gameplay-survie.v143.json, que chaque valeur du registre est celle du code
(lue en exécutant les modules), les statuts PROVISOIRE et BLOCKOUT, que les crochets annoncés existent
dans les fichiers du moteur et y restent peu nombreux, que le module de butin ne tire jamais dans le
générateur de la partie, et que les tests du lot existent. Aucune dépendance externe.
Ce validateur ne déclare ni équilibrage, ni fidélité visuelle, ni essai en navigateur.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/gameplay-survie.v143.json").read_text(encoding="utf8"))

if data.get("version") != "1.43": errors.append("VERSION INATTENDUE")
if data.get("productionReady") is not False or data.get("balance_status") != "not_measured_with_players":
    errors.append("STATUT GLOBAL : productionReady doit être false, équilibrage non mesuré")
if data.get("browser_status") != "not_seen_in_browser": errors.append("STATUT NAVIGATEUR : rien n'a été vu en navigateur")
if not (ROOT / data.get("bible", "")).is_file(): errors.append("BIBLE ABSENTE")
if len(data.get("decisions", [])) != 3: errors.append("TROIS DÉCISIONS ATTENDUES")

for path in data.get("modules", []) + data.get("tests", []):
    if not (ROOT / path).is_file(): errors.append(f"FICHIER ABSENT : {path}")
if len(data.get("modules", [])) != 2 or len(data.get("tests", [])) != 2: errors.append("DEUX MODULES ET DEUX TESTS ATTENDUS")

for bloc in ("butin", "purge"):
    b = data.get(bloc, {})
    if b.get("status") != "PROVISOIRE": errors.append(f"{bloc} : STATUT DOIT ÊTRE PROVISOIRE")
    if b.get("visual_status") != "BLOCKOUT": errors.append(f"{bloc} : VISUEL DOIT ÊTRE BLOCKOUT")
    if b.get("rules_status") != "tested": errors.append(f"{bloc} : STATUT DE RÈGLES INATTENDU")
    if not isinstance(b.get("values"), dict) or not b["values"]: errors.append(f"{bloc} : VALEURS ABSENTES")

kinds = data.get("butin", {}).get("kinds", [])
ids = [k.get("id") for k in kinds]
if ids != ["soin", "balise", "plaque", "signal"]: errors.append("RAMASSAGES : soin, balise, plaque, signal ATTENDUS")
for k in kinds:
    if k.get("status") != "PROVISOIRE" or k.get("visual_status") != "BLOCKOUT": errors.append(f"{k.get('id')} : STATUTS")
    if not isinstance(k.get("name"), str) or not k.get("effect"): errors.append(f"{k.get('id')} : NOM OU EFFET VIDE")
if [k.get("id") for k in kinds if k.get("oncePerRun")] != ["signal"]: errors.append("SEUL LE SIGNAL EST LIMITÉ À UNE FOIS PAR PARTIE")
values = data.get("butin", {}).get("values", {})
table = values.get("table", {})
if list(table) != ids: errors.append("TABLE DE BUTIN : MÊMES IDS QUE LES RAMASSAGES")
elif not all(isinstance(v, int) and v > 0 for v in table.values()) or table["signal"] >= min(table["soin"], table["balise"], table["plaque"]):
    errors.append("TABLE DE BUTIN : POIDS ENTIERS POSITIFS, SIGNAL LE PLUS RARE")
if values.get("contactOpen") is not True: errors.append("CASIERS : OUVERTURE AU CONTACT ATTENDUE (contactOpen)")
if not any("contact" in l and "projectile" in l for l in data.get("limits", [])): errors.append("LIMITES : OUVERTURE AU CONTACT ET PAR PROJECTILES À DÉCRIRE")
if not 0 < values.get("strikeEliteRatio", 0) < 1: errors.append("MITRAILLAGE : LES ÉLITES NE DOIVENT PAS ÊTRE ÉLIMINÉES")
purge = data.get("purge", {})
if purge.get("values", {}).get("difficulties") != ["veteran", "nightmare"] or purge.get("unchanged") != ["recruit", "colonial"]:
    errors.append("PURGE : LÉTALE EN VÉTÉRAN ET CAUCHEMAR, INCHANGÉE EN DESSOUS")
if purge.get("values", {}).get("countdownSeconds", 0) <= 30: errors.append("PURGE : COMPTE À REBOURS PLUS LONG QUE LA TENUE DU PAD")

# ---- Les valeurs du registre sont celles du code --------------------------------------------------------
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {BUTIN, BUTIN_KINDS} from "./prototype/survie-butin-v143.mjs";
import {PURGE, survie30} from "./prototype/survie-purge-v143.mjs";
import {FILM_MISSIONS} from "./prototype/franchise-roster.mjs";
import {DIFFICULTIES} from "./prototype/difficulty.mjs";
console.log(JSON.stringify({BUTIN, PURGE, kinds: BUTIN_KINDS, difficulties: DIFFICULTIES.map(d => d.id),
  admis: ["mission_survival", ...FILM_MISSIONS].every(survie30), exclus: ["mission_survival_apc", "mission_survival_endless", "mission_extract"].some(survie30)}));
"""], cwd=ROOT, capture_output=True, text=True)
if probe.returncode != 0:
    errors.append("LES MODULES NE SE CHARGENT PAS : " + probe.stderr.strip()[-300:])
else:
    code = json.loads(probe.stdout)
    for bloc, name in (("butin", "BUTIN"), ("purge", "PURGE")):
        live = {k: v for k, v in code[name].items() if k not in ("status", "visual")}
        if live != data[bloc]["values"]: errors.append(f"{bloc} : REGISTRE ET CODE DIFFÈRENT")
        if code[name].get("status") != "PROVISOIRE" or code[name].get("visual") != "BLOCKOUT": errors.append(f"{name} : STATUTS DU CODE")
    if code["kinds"] != ids: errors.append("RAMASSAGES : REGISTRE ET CODE DIFFÈRENT")
    if not set(code["PURGE"]["difficulties"]) <= set(code["difficulties"]): errors.append("PURGE : DIFFICULTÉ INCONNUE")
    if not code["admis"] or code["exclus"]: errors.append("CONTRATS : SURVIE DE 30 MINUTES SEULEMENT")

# ---- Crochets : présents, peu nombreux, dans les fichiers annoncés --------------------------------------
NAMES = re.compile(r"survieV143\w+|butin[A-Z]\w+|purge[A-Z]\w+|dessinerButin|dessinerPurge|survie-(?:butin|purge)-v143")
for path, needles in data.get("hooks", {}).items():
    text = (ROOT / path).read_text(encoding="utf8")
    for needle in needles:
        if needle not in text: errors.append(f"{path} : CROCHET ABSENT « {needle} »")
    lines = [l for l in text.splitlines() if NAMES.search(l)]
    if len(lines) > 6: errors.append(f"{path} : {len(lines)} LIGNES DE CROCHET (6 AU PLUS)")

# ---- Déterminisme : aucun tirage dans le générateur de la partie ---------------------------------------
for path in data.get("modules", []):
    text = (ROOT / path).read_text(encoding="utf8")
    if re.search(r"\bs\.rng\s*=|Math\.random|Date\.now|from \"\./core\.mjs\"", text): errors.append(f"{path} : TIRAGE OU DÉPENDANCE INTERDITE")
    if "PROVISOIRE" not in text or "BLOCKOUT" not in text: errors.append(f"{path} : MENTIONS PROVISOIRE ET BLOCKOUT ATTENDUES")
    if "drawImage" in text: errors.append(f"{path} : AUCUNE IMAGE, FORMES SIMPLES SEULEMENT")
if data.get("save", {}).get("fields") != ["butin", "purge"]: errors.append("SAUVEGARDE : CHAMPS butin ET purge")
tests = "".join((ROOT / p).read_text(encoding="utf8") for p in data.get("tests", []) if (ROOT / p).is_file())
for needle in ("ouverture au contact", "ouverture par projectiles conservée", "ancienne sauvegarde", "restoreRun(serializeRun(", "une fois par partie", "score conservé", "comportement antérieur"):
    if needle not in tests: errors.append(f"TESTS : « {needle} » NON COUVERT")
if not data.get("limits"): errors.append("LIMITES NON DÉCLARÉES")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"PASS gameplay survie v1.43 : {len(kinds)} ramassages, {len(values)} valeurs de butin, {len(purge['values'])} valeurs de purge, toutes PROVISOIRES ; visuel BLOCKOUT")
